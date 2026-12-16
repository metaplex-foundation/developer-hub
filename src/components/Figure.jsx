import { useRouter } from 'next/router'

const Figure = ({ src, alt = '', caption, notRounded = false }) => {
  const { basePath } = useRouter()
  const resolvedSrc = src?.startsWith('/') && !src.startsWith('//') ? `${basePath}${src}` : src
  return (
    <figure>
      <img src={resolvedSrc} alt={alt} className={notRounded ? '' : 'rounded-lg'} />
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

export default Figure
