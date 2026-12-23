/** The yellow block under the site header that opens every page. */
export default function Band({ title, children }: { title?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="band">
      <div className="wrap space-y-5 pb-8 pt-8 sm:pt-12">
        {title && <h1 className="title break-words">{title}</h1>}
        {children}
      </div>
    </div>
  );
}
