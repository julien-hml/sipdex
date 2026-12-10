import { cn } from "cn"

type TapeProps = {
  text: string
  className?: string
}

const REPEAT = 4

const Run = () => (
  <span aria-hidden className="text-plum/40">
    ✦
  </span>
)

// A tilted lime band of shouty caps that scrolls slowly. Decorative only: the
// same words are never the sole place a piece of information lives.
export const Tape = ({ text, className }: TapeProps) => (
  <div
    aria-hidden
    className={cn(
      "pointer-events-none overflow-hidden bg-lime py-2.5 text-plum shadow-[0_6px_0_0] shadow-plum/10 select-none",
      className,
    )}
  >
    <div className="flex w-max animate-marquee">
      {[0, 1].map((half) => (
        <div key={half} className="flex shrink-0 items-center">
          {Array.from({ length: REPEAT }, (_, index) => (
            <span
              key={index}
              className="flex items-center gap-6 pr-6 text-lg font-black tracking-tight whitespace-nowrap uppercase italic sm:text-xl"
            >
              {text}
              <Run />
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
)
