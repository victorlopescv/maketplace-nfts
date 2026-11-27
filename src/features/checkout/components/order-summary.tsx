import type { Quote } from '@/contracts'
import { NftImage } from '@/shared/components/nft-image'
import { formatEthDisplay } from '@/shared/lib/eth'

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? 'text-base font-bold' : undefined}>{label}</dt>
      <dd className={strong ? 'text-lg font-bold text-orange' : undefined}>{value} ETH</dd>
    </div>
  )
}

/** "Seus NFTs": itens, subtotal, desconto, taxa e total, TODOS vindos da cotação da API. */
export function OrderSummary({ quote }: { quote: Quote }) {
  return (
    <section aria-labelledby="seus-nfts" className="flex flex-col gap-3">
      <h2 id="seus-nfts" className="text-base font-bold">
        Seus NFTs
      </h2>
      <ul className="flex flex-col gap-2">
        {quote.lines.map((line) => (
          <li
            key={line.itemId}
            className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg bg-brown-warm p-2"
          >
            <NftImage slug={line.image} alt={line.imageAlt} sizes="56px" className="rounded-md" />
            <div className="min-w-0">
              <p className="truncate font-bold">{line.name}</p>
              <p className="text-muted-foreground">
                ID do token: #{line.tokenId} · (x {line.quantity})
              </p>
            </div>
            <p className="font-bold text-orange">{formatEthDisplay(line.lineTotal)} ETH</p>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-1.5 border-t border-border pt-3">
        <Row label="Subtotal" value={formatEthDisplay(quote.subtotal)} />
        <Row
          label={`Desconto do lançamento${quote.coupon ? ` (${quote.coupon.code})` : ''}`}
          value={`(-) ${formatEthDisplay(quote.discount)}`}
        />
        <Row label="Taxa de rede" value={formatEthDisplay(quote.networkFee)} />
        <Row label="Total" value={formatEthDisplay(quote.total)} strong />
      </dl>
    </section>
  )
}
