import type { ProviderId } from '../contracts'

const marks: Record<ProviderId, string> = {
  claude: 'claudeapp',
  gpt: 'openaiapp',
  gemini: 'sparkle',
  llama: 'meta',
  'deska-agent': 'deska',
}

export function ProviderMark({ provider, size = 18 }: { provider: ProviderId; size?: number }) {
  return <img src={import.meta.env.BASE_URL + 'logos/' + marks[provider] + '.svg'} alt="" width={size} height={size} />
}
