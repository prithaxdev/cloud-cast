type Props = { title: string; notes: [name: string, text: string][] }

/**
 * Explains a page in plain words. It needs no forecast, so the page still says
 * something when the weather can't load. Google is one such visitor: the
 * weather service turns crawlers away.
 */
export function Notes({ title, notes }: Props) {
  return (
    <section className="wrap pb-20">
      <h2 className="mb-8 type-title">{title}</h2>
      <dl className="grid grid-cols-1 gap-x-9 gap-y-6 md:grid-cols-2 xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none">
        {notes.map(([name, text]) => (
          <div key={name} className="flex flex-col gap-2 border-t border-rule pt-4">
            <dt className="type-subhead">{name}</dt>
            <dd className="max-w-[34em] type-body">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
