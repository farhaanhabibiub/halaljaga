type Props = { menu: { nama: string; hasil: string; alasan: string }[] };

export function TabelPerubahan({ menu }: Props) {
  return (
    <ul className="divide-y divide-stone-200 border-y border-stone-200">
      {menu.map((m) => (
        <li key={m.nama} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr]">
          <span className="font-medium">{m.nama}</span>
          <span>
            <span className="block">{m.hasil}</span>
            <span className="block text-sm text-stone-600">{m.alasan}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
