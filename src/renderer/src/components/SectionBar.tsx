import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Section } from '../../../shared/types'
import { CUSTOM_COLORS, colorForName, customLabel, customName, isCustomLabel, sectionColor } from '../../../shared/sections'
import { createSection, mergeWithNext, moveBoundary, removeSection, renameSection, snapTo, splitAt } from '../lib/edits'

// nomes em português (a guia de voz fala em português)
export const SECTION_LABELS: Record<string, { name: string; color: string }> = {
  intro: { name: 'Intro', color: '#8a8a92' },
  verse: { name: 'Verso', color: '#3d8bff' },
  prechorus: { name: 'Pré-refrão', color: '#33c7d6' },
  chorus: { name: 'Refrão', color: '#ff5b1f' },
  bridge: { name: 'Ponte', color: '#7b61ff' },
  solo: { name: 'Solo', color: '#e2407a' },
  inst: { name: 'Instrumental', color: '#b8d63a' },
  break: { name: 'Pausa', color: '#55555c' },
  outro: { name: 'Final', color: '#a8a8b2' }
}

const info = (s: Section): { name: string; color: string } =>
  SECTION_LABELS[s.label] ?? { name: customName(s.label) ?? s.label, color: sectionColor(s.label, s.color) ?? '#8a8a92' }

// o nome digitado é igual a um dos 9 fixos? usa a chave fixa (e o celular/MIDI reconhecem)
const fixedKey = (name: string): string | null => {
  const q = name.trim().toLowerCase()
  return Object.entries(SECTION_LABELS).find(([, v]) => v.name.toLowerCase() === q)?.[0] ?? null
}

interface Props {
  sections: Section[]
  duration: number
  downbeats: number[] // a borda arrastada e a divisão grudam no "1" do click
  getPosition: () => number
  onGoTo: (index: number) => void // clique: vai para a parte (na virada do compasso, tocando)
  pendingIndex?: number | null // parte escolhida esperando a virada do compasso
  onChange: (sections: Section[]) => void
  onLoop: (index: number) => void
}

// form de nome/cor: renomear uma parte ou criar a que acabou de ser marcada
interface Form {
  index: number | null // null = criação (start/end marcados na barra)
  start?: number
  end?: number
  name: string
  color: string
}

/* faixa das seções acima da régua: clique vai para a seção; arrastar a borda
   esquerda move o começo; botão direito: loop, dividir, juntar, excluir, renomear,
   criar parte personalizada (marca início e fim clicando na barra) */
export function SectionBar({ sections, duration, downbeats, getPosition, onGoTo, pendingIndex = null, onChange, onLoop }: Props): React.ReactElement {
  const [menu, setMenu] = useState<{ index: number; x: number; y: number } | null>(null)
  const [drag, setDrag] = useState<{ index: number; t: number } | null>(null)
  const [mark, setMark] = useState<number | null>(null) // 1º clique da criação (tempo marcado)
  const [form, setForm] = useState<Form | null>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const pct = (t: number): number => (duration > 0 ? Math.min(100, Math.max(0, (t / duration) * 100)) : 0)
  const shown = drag ? moveBoundary(sections, drag.index, drag.t) : sections

  const timeAt = (clientX: number): number => {
    const r = barRef.current?.getBoundingClientRect()
    if (!r) return 0
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration
  }

  // Esc cancela a marcação
  useEffect(() => {
    if (mark === null) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') setMark(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mark])

  const markClick = (clientX: number): void => {
    const t = snapTo(downbeats, timeAt(clientX))
    if (mark === null) {
      setMark(t)
      return
    }
    const [start, end] = t < mark ? [t, mark] : [mark, t]
    setMark(null)
    if (end - start < 0.5) return // o segundo clique saiu em cima do primeiro: ignora
    setForm({ index: null, start, end, name: '', color: CUSTOM_COLORS[0] })
  }

  const saveForm = (): void => {
    if (!form) return
    const name = form.name.trim()
    if (!name) return
    if (form.index === null) {
      const key = fixedKey(name)
      onChange(createSection(sections, form.start!, form.end!, key ?? customLabel(name), key ? undefined : form.color))
    } else {
      const key = fixedKey(name)
      onChange(renameSection(sections, form.index, key ?? customLabel(name), key ? null : form.color))
    }
    setForm(null)
  }

  const item = 'no-drag text-left px-2.5 py-[9px] rounded-lg text-[13px] font-semibold text-[#e6e6e8] hover:bg-btn2 disabled:opacity-35 disabled:hover:bg-transparent'
  const pos = getPosition()
  const menuSection = menu ? sections[menu.index] : null
  const canSplit = !!menuSection && pos > menuSection.start + 0.5 && pos < menuSection.end - 0.5

  const formBlock = (
    <div className="flex flex-col gap-1.5 px-1.5 pb-1">
      <input
        autoFocus
        value={form!.name}
        onChange={(e) => setForm({ ...form!, name: e.target.value })}
        onKeyDown={(e) => e.key === 'Enter' && saveForm()}
        maxLength={28}
        placeholder="Nome da parte (ex.: Fingerstyle)…"
        className="no-drag h-9 px-3 rounded-lg bg-pop border border-ln2 text-[13px] outline-none placeholder:text-dim focus:border-acc"
      />
      <div className="flex items-center gap-1.5">
        {CUSTOM_COLORS.map((c) => (
          <button
            key={c}
            title={c}
            onClick={() => setForm({ ...form!, color: c })}
            className={`no-drag w-[22px] h-[22px] rounded-full border-2 ${form!.color === c ? 'border-white' : 'border-transparent'}`}
            style={{ background: c }}
          />
        ))}
        <button onClick={saveForm} disabled={!form!.name.trim()} className={`${item} ml-auto !py-1.5 rounded-full bg-acc !text-acc-ink font-extrabold px-3 disabled:opacity-40`}>
          {form!.index === null ? 'Criar' : 'Usar'}
        </button>
      </div>
    </div>
  )

  return (
    <div className="w-full">
      <div ref={barRef} className="relative h-[38px] border-b border-chip">
        {shown.map((s, i) => {
          const { name, color } = info(s)
          return (
            <div
              key={`${i}-${s.label}-${s.color ?? ''}`}
              className="absolute top-[5px] bottom-[5px]"
              style={{ left: `${pct(s.start)}%`, width: `calc(${pct(s.end) - pct(s.start)}% - 2px)` }}
            >
              <button
                onClick={() => onGoTo(i)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  if (mark !== null) {
                    setMark(null)
                    return
                  }
                  setMenu({ index: i, x: e.clientX, y: e.clientY })
                }}
                title={`${name} — clique: ir para cá (tocando, na virada do compasso) · arraste a borda esquerda para mover · botão direito: editar`}
                className={`no-drag w-full h-full rounded-[7px] text-[12px] font-bold pl-3 pr-1.5 truncate text-left hover:brightness-125 ${pendingIndex === i ? 'animate-pulse ring-1 ring-white/70' : ''}`}
                style={{ background: `${color}1f`, border: `1.5px solid ${color}66`, color: '#d6d6da' }}
              >
                {name}
              </button>
              {i > 0 && (
                <div
                  title="Arraste para mover o começo desta seção"
                  className="no-drag absolute left-0 top-0 h-full w-[7px] cursor-ew-resize z-10 rounded-l-[7px]" style={{ background: color }}
                  onPointerDown={(e) => {
                    e.preventDefault()
                    e.currentTarget.setPointerCapture(e.pointerId)
                    setDrag({ index: i, t: s.start })
                  }}
                  onPointerMove={(e) => {
                    if (drag?.index === i) setDrag({ index: i, t: snapTo(downbeats, timeAt(e.clientX)) })
                  }}
                  onPointerUp={() => {
                    if (drag?.index === i) onChange(moveBoundary(sections, i, drag.t))
                    setDrag(null)
                  }}
                />
              )}
            </div>
          )
        })}
        {/* marcação da parte nova: o clique passa a marcar início e fim na grade do click */}
        {mark !== null && (
          <>
            <div
              className="absolute inset-0 z-20 cursor-crosshair"
              onClick={(e) => markClick(e.clientX)}
              onContextMenu={(e) => {
                e.preventDefault()
                setMark(null)
              }}
            />
            <div className="absolute top-0 bottom-0 w-[2px] bg-acc z-30 pointer-events-none" style={{ left: `${pct(mark)}%` }} />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none font-mono text-[11px] font-bold text-acc2 whitespace-nowrap">
              clique onde termina a parte (Esc cancela)
            </span>
          </>
        )}
      </div>
      {menu &&
        menuSection &&
        createPortal(
          <div className="fixed inset-0 z-50" onClick={() => setMenu(null)} onContextMenu={(e) => { e.preventDefault(); setMenu(null) }}>
            <div
              className="absolute bg-chip border border-ln3 rounded-[14px] p-1.5 flex flex-col min-w-[280px] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
              style={{ left: Math.min(menu.x, window.innerWidth - 210), top: Math.max(8, Math.min(menu.y, window.innerHeight - 560)) }}
              onClick={(e) => e.stopPropagation()}
            >
              {(
                [
                  ['Loop desta seção', () => onLoop(menu.index), true],
                  ['Dividir no ponto atual', () => onChange(splitAt(sections, snapTo(downbeats, pos))), canSplit],
                  ['Juntar com a próxima', () => onChange(mergeWithNext(sections, menu.index)), menu.index < sections.length - 1],
                  ['Excluir seção', () => onChange(removeSection(sections, menu.index)), sections.length > 1]
                ] as [string, () => void, boolean][]
              ).map(([label, action, enabled]) => (
                <button
                  key={label}
                  disabled={!enabled}
                  onClick={() => {
                    action()
                    setMenu(null)
                  }}
                  className={item}
                >
                  {label}
                </button>
              ))}
              <div className="h-px bg-ln2 mx-1.5 my-1" />
              <span className="px-2.5 pt-1.5 pb-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-dim uppercase">Renomear</span>
              {Object.entries(SECTION_LABELS).map(([label, { name, color }]) => (
                <button
                  key={label}
                  onClick={() => {
                    onChange(renameSection(sections, menu.index, label, null)) // chave fixa: sem cor própria
                    setMenu(null)
                  }}
                  className={`${item} flex items-center gap-2`}
                >
                  <span className="w-2 h-2 rounded-full" style={{ background: color }} />
                  {name}
                  {menuSection.label === label && <span className="ml-auto text-white/40">✓</span>}
                </button>
              ))}
              <div className="h-px bg-ln2 mx-1.5 my-1" />
              <button
                onClick={() => {
                  const cur = customName(menuSection.label)
                  setForm({ index: menu.index, name: cur ?? '', color: menuSection.color ?? colorForName(cur ?? '') })
                  setMenu(null)
                }}
                className={item}
              >
                {isCustomLabel(menuSection.label) ? 'Editar nome e cor…' : 'Nome personalizado…'}
              </button>
              {isCustomLabel(menuSection.label) && menuSection.color && (
                <button
                  onClick={() => {
                    onChange(renameSection(sections, menu.index, menuSection.label, null)) // cor estável pelo nome
                    setMenu(null)
                  }}
                  className={item}
                >
                  Cor automática pelo nome
                </button>
              )}
              <button
                onClick={() => {
                  setForm(null)
                  setMenu(null)
                  setMark(snapTo(downbeats, getPosition())) // começa do ponto atual; um clique marca o fim
                }}
                className={item}
              >
                Criar parte aqui…
              </button>
            </div>
          </div>,
          document.body
        )}
      {form &&
        createPortal(
          <div className="fixed inset-0 z-50" onClick={() => setForm(null)}>
            <div
              className="absolute left-1/2 top-[22%] -translate-x-1/2 w-[340px] bg-chip border border-ln3 rounded-[14px] p-3 flex flex-col gap-2 shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="px-1.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-dim uppercase">
                {form.index === null ? `Nova parte ${fmt(form.start!)} – ${fmt(form.end!)}` : 'Nome personalizado'}
              </span>
              {formBlock}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

const fmt = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
