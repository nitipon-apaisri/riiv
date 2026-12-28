import changelog from '../../../../../CHANGELOG.md?raw'
import { Title } from './parts'

// What comes before the first version is about the file itself.
const BLOCKS = changelog.slice(changelog.indexOf('\n## ')).trim().split(/\n\n+/)

// shortcut: only headings, paragraphs and one-line bullets, use a Markdown package if an entry needs more.
function Block({ text }: { text: string }) {
  if (text.startsWith('## ')) {
    return (
      <h3 className="mt-6 border-t border-border pt-5 text-[17px] font-semibold first-of-type:mt-0 first-of-type:border-0 first-of-type:pt-0">
        {text.slice(3)}
      </h3>
    )
  }
  if (text.startsWith('### ')) return <h4 className="pt-3 font-medium">{text.slice(4)}</h4>
  if (text.startsWith('- ')) {
    return (
      <ul className="list-disc space-y-1 pt-1 pl-4.5 text-muted-foreground">
        {text.split('\n').map((line) => (
          <li key={line}>{line.slice(2)}</li>
        ))}
      </ul>
    )
  }
  return <p className="pt-1">{text}</p>
}

export function WhatsNew() {
  return (
    <>
      <Title>What’s new</Title>
      {BLOCKS.map((text, index) => (
        <Block key={index} text={text} />
      ))}
    </>
  )
}
