interface HtmlFragmentProps {
  markup: string;
}

export default function HtmlFragment({ markup }: HtmlFragmentProps) {
  return (
    <div
      className="html-fragment"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
