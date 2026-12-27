// parte personalizada (SE1): o label guarda "txt:<nome livre>", o mesmo padrão dos
// acordes editados à mão ("txt:Gm7"). As 9 chaves fixas continuam puras.
export const TXT_PREFIX = 'txt:'

export const isCustomLabel = (label: string): boolean => label.startsWith(TXT_PREFIX)

// nome livre de um label personalizado; null = chave fixa (intro, verse...)
export const customName = (label: string): string | null =>
  label.startsWith(TXT_PREFIX) ? label.slice(TXT_PREFIX.length) : null

export const customLabel = (name: string): string => TXT_PREFIX + name.trim()

// cores oferecidas na paleta de "Renomear/Criar parte" (diferem bem das 9 fixas)
export const CUSTOM_COLORS = ['#f0a63a', '#3ecf8e', '#c65cff', '#ff7a90', '#53b7ff', '#d6e04a', '#ff6565', '#9adccb']

// cor estável para nome sem cor escolhida: o mesmo nome dá sempre na mesma cor
export function colorForName(name: string): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return CUSTOM_COLORS[h % CUSTOM_COLORS.length]
}

// cor para pintar a seção: a escolhida, ou a estável pelo nome; as 9 fixas vêm de SectionBar
export function sectionColor(label: string, color?: string): string | null {
  const name = customName(label)
  if (name === null) return null
  return color ?? colorForName(name)
}

// SE2: "ir para o próximo <nome>" casa o label exato ou o nome livre sem o prefixo,
// sem diferenciar maiúscula (o nome digitado no MIDI pode não ter o acento exato)
export function labelMatches(label: string, want: string): boolean {
  if (label === want) return true
  const name = customName(label)
  return name !== null && name.toLowerCase() === want.trim().toLowerCase()
}
