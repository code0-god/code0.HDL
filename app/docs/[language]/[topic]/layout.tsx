export default function DocsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <article className="prose dark:prose-invert max-w-none">
        {children}
      </article>
    </div>
  )
}
