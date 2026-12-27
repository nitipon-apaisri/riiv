import catalog from '../catalog/catalog.json'
import { detectAll } from '../src/main/detect'
import { catalogSchema } from '../src/shared/catalog.schema'

async function main(): Promise<void> {
  const items = catalogSchema.parse(catalog)
  const start = performance.now()
  const statuses = await detectAll(items)
  const seconds = ((performance.now() - start) / 1000).toFixed(1)

  console.table(
    Object.fromEntries(
      items.map(({ id }) => {
        const { state, source = '', version = '', path = '', error } = statuses[id]!
        return [id, { state, source, version, 'path or error': error ?? path }]
      })
    )
  )
  const count = (state: string) => Object.values(statuses).filter((s) => s.state === state).length
  console.log(
    `${count('installed')} installed, ${count('missing')} missing, ${count('error')} errors, in ${seconds} s`
  )
}

void main()
