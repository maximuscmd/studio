
export default function Logo() {
  return (
    <div className="bg-primary text-primary-foreground p-2 rounded-lg flex flex-col items-center justify-center w-12 h-12">
      <span className="font-bold text-xl font-headline leading-tight">CS</span>
      <div className="bg-primary-foreground rounded-full px-2 py-0.5 -mt-1">
        <span className="text-primary text-[0.6rem] font-bold font-body tracking-widest uppercase">insight</span>
      </div>
    </div>
  );
}
