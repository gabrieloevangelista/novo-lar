"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowSquareOut, ArrowsIn, ArrowsOut, MapTrifold, Minus, Plus } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";

// Contornos oficiais do IBGE, lidos direto do serviço público (sem arquivo no projeto)
const IBGE = "https://servicodados.ibge.gov.br/api";
const MESH = "formato=application/vnd.geo+json&qualidade=minima";

type Ring = [number, number][];
interface Feature {
  properties: { codarea: string };
  geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] };
}
interface Geo {
  states: Feature[];
  cities: Feature[];
  cityCodes: Map<string, string>;
}

const SP_CODE = "35";
const SCALE = 100000;
/** Projeção Web Mercator, a mesma dos mapas de rua, para os pontos coincidirem nos dois modos */
function project(lon: number, lat: number): [number, number] {
  const phi = (lat * Math.PI) / 180;
  return [
    ((lon + 180) / 360) * SCALE,
    ((1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2) * SCALE,
  ];
}

const polygons = (f: Feature): Ring[][] =>
  f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;

const pathOf = (f: Feature) =>
  polygons(f)
    .flatMap((rings) =>
      rings.map((ring) => `M${ring.map(([lon, lat]) => project(lon, lat).map((n) => n.toFixed(1)).join(",")).join("L")}Z`)
    )
    .join("");

/** Centro aproximado do município: meio do retângulo que envolve o contorno principal */
function centerOf(f: Feature): [number, number] {
  const ring = polygons(f)
    .map((p) => p[0])
    .sort((a, b) => b.length - a.length)[0];
  const lons = ring.map((p) => p[0]);
  const lats = ring.map((p) => p[1]);
  return project((Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2);
}

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

let geoRequest: Promise<Geo> | null = null;
function loadGeo() {
  const get = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  };
  geoRequest ??= Promise.all([
    get(`${IBGE}/v3/malhas/paises/BR?intrarregiao=UF&${MESH}`),
    get(`${IBGE}/v3/malhas/estados/${SP_CODE}?intrarregiao=municipio&${MESH}`),
    get(`${IBGE}/v1/localidades/estados/${SP_CODE}/municipios`),
  ]).then(([states, cities, names]) => ({
    states: states.features as Feature[],
    cities: cities.features as Feature[],
    cityCodes: new Map((names as { id: number; nome: string }[]).map((m) => [normalize(m.nome), String(m.id)])),
  }));
  geoRequest.catch(() => (geoRequest = null));
  return geoRequest;
}

function areaFor(west: number, south: number, east: number, north: number) {
  const [x0, y0] = project(west, north);
  const [x1, y1] = project(east, south);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

const VIEWS = {
  sp: areaFor(-53.3, -25.4, -44.0, -19.7),
  br: areaFor(-74.2, -34.0, -34.5, 5.5),
};

const MAX_ZOOM = 80;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(1, z));

function streetTiles(view: { x: number; y: number; w: number; h: number }, pixels: number) {
  const z = Math.min(17, Math.max(3, Math.round(Math.log2((pixels * SCALE) / (256 * view.w)))));
  const size = SCALE / 2 ** z;
  const tiles: { key: string; url: string; x: number; y: number }[] = [];
  for (let tx = Math.floor(view.x / size); tx * size < view.x + view.w; tx++) {
    for (let ty = Math.floor(view.y / size); ty * size < view.y + view.h; ty++) {
      tiles.push({ key: `${z}/${tx}/${ty}`, url: `https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`, x: tx * size, y: ty * size });
    }
  }
  return { tiles, size };
}

export function DevelopmentsMap() {
  const { developments } = usePlatform();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<"vetor" | "mapa">("vetor");
  const [focus, setFocus] = useState<keyof typeof VIEWS>("sp");
  const [selected, setSelected] = useState("");

  useEffect(() => {
    let alive = true;
    loadGeo().then(
      (data) => alive && setGeo(data),
      () => alive && setFailed(true)
    );
    return () => {
      alive = false;
    };
  }, []);

  const [camera, setCamera] = useState({ zoom: 1, cx: VIEWS.sp.cx, cy: VIEWS.sp.cy });
  const [expanded, setExpanded] = useState(false);
  const [size, setSize] = useState({ width: 500, height: 312 });
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, y: 0, moved: false, active: false });

  const base = VIEWS[focus];
  const fit = Math.max(base.w, (base.h * size.width) / size.height);
  const w = fit / camera.zoom;
  const h = (w * size.height) / size.width;
  const view = { x: camera.cx - w / 2, y: camera.cy - h / 2, w, h };
  /** unidades do mapa por pixel da tela */
  const unit = w / size.width;

  const showArea = (next: keyof typeof VIEWS) => {
    setFocus(next);
    setCamera({ zoom: 1, cx: VIEWS[next].cx, cy: VIEWS[next].cy });
  };

  /** Aproxima ou afasta mantendo parado o ponto (px, py) da caixa; sem ponto, usa o centro */
  const zoomBy = (factor: number, px = size.width / 2, py = size.height / 2) =>
    setCamera((c) => {
      const zoom = clampZoom(c.zoom * factor);
      const before = fit / c.zoom / size.width;
      const after = fit / zoom / size.width;
      return {
        zoom,
        cx: c.cx + (px - size.width / 2) * (before - after),
        cy: c.cy + (py - size.height / 2) * (before - after),
      };
    });

  const ready = Boolean(geo);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [ready]);

  // Roda do mouse: em tela cheia aproxima direto; no painel pede Ctrl, para não prender a rolagem da página
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const onWheel = (e: WheelEvent) => {
      if (!expanded && !e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = box.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.25 : 0.8, e.clientX - rect.left, e.clientY - rect.top);
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  });

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  const shapes = useMemo(
    () =>
      geo && {
        states: geo.states.map((f) => ({ code: f.properties.codarea, d: pathOf(f) })),
        cities: geo.cities.map((f) => pathOf(f)).join(""),
      },
    [geo]
  );

  // Um ponto por cidade: os empreendimentos não têm coordenada própria cadastrada
  const { points, missing } = useMemo(() => {
    const byCity = new Map<string, typeof developments>();
    for (const dev of developments) {
      const key = dev.city;
      byCity.set(key, [...(byCity.get(key) ?? []), dev]);
    }
    const centers = new Map(geo?.cities.map((f) => [f.properties.codarea, f]));
    let missing = 0;
    const points = [...byCity.entries()].flatMap(([city, list]) => {
      const code = list[0].state === "SP" ? geo?.cityCodes.get(normalize(city)) : undefined;
      const feature = code ? centers.get(code) : undefined;
      if (!feature) {
        missing += list.length;
        return [];
      }
      return [{ city, list, at: centerOf(feature) }];
    });
    points.sort((a, b) => b.list.length - a.list.length);
    return { points, missing: geo ? missing : 0 };
  }, [developments, geo]);

  const street = mode === "mapa" ? streetTiles(view, size.width) : null;
  const max = points[0]?.list.length ?? 1;
  const current = points.find((p) => p.city === selected);

  const toggle = <T extends string>(value: T, set: (v: T) => void, options: [T, string][], label: string) => (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-[var(--border-strong)] p-0.5">
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => set(option)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            value === option ? "bg-[var(--surface-strong)] text-white" : "text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );

  return (
    <section
      className={
        expanded
          ? "fixed inset-0 z-[200] flex flex-col overflow-hidden bg-white p-4"
          : "rounded-2xl border border-[var(--border-subtle)] bg-white p-5"
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MapTrifold size={18} weight="duotone" className="text-[#182932]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Mapa dos loteamentos</h2>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            {developments.length - missing} em {points.length} cidades
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {toggle(focus, showArea, [["sp", "Interior de SP"], ["br", "Brasil"]], "Área do mapa")}
          {toggle(mode, setMode, [["vetor", "Vetor"], ["mapa", "Mapa"]], "Tipo de mapa")}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            {expanded ? <ArrowsIn size={14} aria-hidden="true" /> : <ArrowsOut size={14} aria-hidden="true" />}
            {expanded ? "Sair da tela cheia" : "Tela cheia"}
          </button>
        </div>
      </div>

      {failed ? (
        <p className="text-xs text-[var(--ink-muted)]">Não foi possível carregar o mapa do IBGE. Recarregue a página.</p>
      ) : !shapes ? (
        <p role="status" className="text-xs text-[var(--ink-muted)]">Carregando o mapa...</p>
      ) : (
        <div className={`grid gap-4 ${expanded ? "min-h-0 flex-1 grid-rows-[1fr_auto] lg:grid-cols-[1fr_18rem] lg:grid-rows-1" : "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}>
        <div
          ref={boxRef}
          className={`relative min-w-0 overflow-hidden rounded-xl bg-[var(--surface-canvas)] ${expanded ? "min-h-0" : "h-72"}`}
        >
          <svg
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            className="absolute inset-0 h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, y: e.clientY, moved: false, active: true };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d.active) return;
              const dx = e.clientX - d.x;
              const dy = e.clientY - d.y;
              if (!d.moved) {
                if (Math.hypot(dx, dy) < 4) return;
                d.moved = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }
              d.x = e.clientX;
              d.y = e.clientY;
              setCamera((c) => ({ ...c, cx: c.cx - dx * unit, cy: c.cy - dy * unit }));
            }}
            onPointerUp={() => (drag.current.active = false)}
            onPointerCancel={() => (drag.current.active = false)}
            onDoubleClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              zoomBy(2, e.clientX - rect.left, e.clientY - rect.top);
            }}
          >
            {street ? (
              street.tiles.map((t) => <image key={t.key} href={t.url} x={t.x} y={t.y} width={street.size} height={street.size} />)
            ) : (
              <g vectorEffect="non-scaling-stroke">
                {shapes.states.map((s) => (
                  <path
                    key={s.code}
                    d={s.d}
                    fill={s.code === SP_CODE ? "#dfe9ec" : "#ffffff"}
                    stroke="#9fb4bc"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {focus === "sp" && (
                  <path d={shapes.cities} fill="none" stroke="#b9cbd1" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
                )}
              </g>
            )}
            {[...points].reverse().map(({ city, list, at }) => {
              // Tamanho fixo em pixels, qualquer que seja o zoom
              const near = focus === "sp" || camera.zoom >= 3;
              const r = unit * (near ? 6 + 7 * Math.sqrt(list.length / max) : 2.5 + 2.5 * Math.sqrt(list.length / max));
              const active = city === selected;
              return (
                <g
                  key={city}
                  role="button"
                  tabIndex={0}
                  aria-label={`${city}: ${list.length} empreendimento(s)`}
                  onClick={() => !drag.current.moved && setSelected(active ? "" : city)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(active ? "" : city);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <title>{`${city}: ${list.length}`}</title>
                  <circle cx={at[0]} cy={at[1]} r={r} fill={active ? "#34b3b8" : "#182932"} fillOpacity={0.88} stroke="#fff" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                  {near && list.length > 1 && (
                    <text x={at[0]} y={at[1]} dy="0.35em" textAnchor="middle" fill="#fff" fontSize={r * 0.95} fontWeight={700}>
                      {list.length}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <div className="absolute top-2 right-2 flex flex-col overflow-hidden rounded-lg border border-[var(--border-strong)] bg-white shadow-sm">
            <button type="button" aria-label="Aproximar" onClick={() => zoomBy(1.6)} disabled={camera.zoom >= MAX_ZOOM} className="grid h-8 w-8 place-items-center hover:bg-[var(--surface-subtle)] disabled:opacity-40">
              <Plus size={14} weight="bold" aria-hidden="true" />
            </button>
            <button type="button" aria-label="Afastar" onClick={() => zoomBy(1 / 1.6)} disabled={camera.zoom <= 1} className="grid h-8 w-8 place-items-center border-t border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)] disabled:opacity-40">
              <Minus size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
          {street && (
            <span className="absolute right-1 bottom-1 rounded bg-white/90 px-1.5 py-0.5 text-[10px] text-[var(--ink-muted)]">
              © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">OpenStreetMap</a>
            </span>
          )}
        </div>

        <div className={`flex min-w-0 flex-col gap-3 ${expanded ? "max-h-56 min-h-0 lg:max-h-none" : "h-72"}`}>
      <div className={`flex flex-wrap content-start gap-1.5 overflow-y-auto ${current ? "max-h-24 shrink-0" : "min-h-0 flex-1"}`}>
        {points.map((p) => (
          <button
            key={p.city}
            type="button"
            aria-pressed={p.city === selected}
            onClick={() => setSelected(p.city === selected ? "" : p.city)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
              p.city === selected ? "border-[var(--surface-strong)] bg-[var(--surface-strong)] text-white" : "border-[var(--border-subtle)] text-[var(--ink-primary)]"
            }`}
          >
            {p.city} · {p.list.length}
          </button>
        ))}
      </div>

      {current && (
        <ul className="grid min-h-0 flex-1 content-start gap-1.5 overflow-y-auto">
          {current.list.map((dev) => (
            <li key={dev.id} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-canvas)] px-3 py-2 text-xs">
              <Link href={`/terrenos/${dev.slug}`} className="truncate font-semibold text-[var(--ink-primary)] hover:underline">
                {dev.name}
              </Link>
              <a
                href={dev.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dev.name} ${dev.city} ${dev.state}`)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Abrir ${dev.name} no Google Maps`}
                className="shrink-0 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <ArrowSquareOut size={14} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {!current && <p className="text-xs text-[var(--ink-muted)]">Clique em uma cidade para ver os empreendimentos.</p>}
        </div>
        </div>
      )}
      {missing > 0 && <p className="mt-2 text-[11px] text-[var(--ink-muted)]">{missing} sem cidade reconhecida no mapa.</p>}
    </section>
  );
}
