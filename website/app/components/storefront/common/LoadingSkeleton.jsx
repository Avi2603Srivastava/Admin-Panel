export function SectionSkeleton({ cards = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {Array.from({ length: cards }).map((_, idx) => (
        <div
          key={idx}
          className="border border-[#E8DDC9] bg-[#FAF7F0]/60 p-4 space-y-3 animate-pulse"
        >
          <div className="h-56 bg-[#E8DDC9]/55" />
          <div className="h-4 w-2/3 bg-[#E8DDC9]/70" />
          <div className="h-3 w-1/2 bg-[#E8DDC9]/50" />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="w-full h-[520px] sm:h-[600px] bg-[#FAF7F0] border-b border-[#E8DDC9] animate-pulse flex items-center justify-center">
      <div className="text-center space-y-4 px-6">
        <div className="h-3 w-36 bg-[#E8DDC9] mx-auto" />
        <div className="h-10 w-72 sm:w-96 bg-[#E8DDC9] mx-auto" />
        <div className="h-4 w-64 bg-[#E8DDC9]/70 mx-auto" />
      </div>
    </div>
  );
}
