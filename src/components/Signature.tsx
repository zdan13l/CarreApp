// A signature in the colour of the text around it: the nickname of whoever signs, in a cursive hand. It shrinks as the name gets longer.
export default function Signature({ name }: { name: string }) {
  return (
    <span className="signature" role="img" aria-label={`Firma de ${name}`} style={{ ['--letters' as string]: Math.max(name.length, 8) }}>
      {name}
    </span>
  )
}
