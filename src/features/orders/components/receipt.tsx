import { Link } from '@tanstack/react-router'

import { Button } from '@/components/ui/button'
import { ThankYouIcon } from '@/components/icons/thank-you-icon'
import type { Order } from '@/contracts'
import { NftImage } from '@/shared/components/nft-image'
import { formatEthDisplay } from '@/shared/lib/eth'
import { NETWORK_NAMES, WALLET_TYPE_LABELS, shortHash } from '@/shared/lib/wallet-labels'

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="lg:px-4 lg:first:pl-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  )
}

/**
 * Recibo do pedido CONFIRMADO. Reproduz o snapshot gravado no pedido: preço, taxa e total
 * não mudam se o catálogo mudar depois (enunciado §3).
 */
export function Receipt({ order }: { order: Order }) {
  const network = NETWORK_NAMES[order.network]
  return (
    <article
      aria-labelledby="recibo-titulo"
      className="mx-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-card"
    >
      <header className="flex flex-col items-center gap-4 border-b border-orange-detail p-6 text-center">
        <ThankYouIcon className="size-16 text-orange-detail" />
        <h1 id="recibo-titulo" className="text-lg font-bold text-beige">
          Seus NFTs agora estão na sua carteira
        </h1>
      </header>

      <dl className="grid grid-cols-2 gap-4 border-b border-orange-detail p-6 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-orange-detail">
        <Fact label="ID da transação" value={order.txHash ? shortHash(order.txHash) : '—'} />
        <Fact label="Data" value={dateFormat.format(new Date(order.createdAt))} />
        <Fact label="Total" value={`${formatEthDisplay(order.total)} ETH`} />
        <Fact label="Carteira" value={WALLET_TYPE_LABELS[order.wallet.walletType]} />
      </dl>

      <section aria-labelledby="detalhes-titulo" className="p-6">
        <h2 id="detalhes-titulo" className="font-bold">
          Detalhes da transação
        </h2>
        <div
          aria-hidden="true"
          className="mt-3 flex justify-between border-b border-border pb-2 font-bold"
        >
          <span>NFTs</span>
          <span>Subtotal</span>
        </div>
        <ul className="divide-y divide-border">
          {order.lines.map((line) => (
            <li
              key={`${line.nftId}-${line.editionId}`}
              className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3 py-3"
            >
              <NftImage slug={line.image} alt={line.imageAlt} className="rounded-lg" />
              <div className="min-w-0">
                <p className="font-bold">{line.name}</p>
                <p className="text-muted-foreground">ID do token: #{line.tokenId}</p>
              </div>
              <div className="text-right">
                <p className="text-muted-foreground">(x {line.quantity})</p>
                <p className="font-bold text-orange">{formatEthDisplay(line.lineTotal)} ETH</p>
              </div>
            </li>
          ))}
        </ul>

        <dl className="mt-4 flex flex-col gap-1 border-t border-border pt-4">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatEthDisplay(order.subtotal)} ETH</dd>
          </div>
          <div className="flex justify-between">
            <dt>Desconto{order.coupon ? ` (${order.coupon})` : ''}</dt>
            <dd>(-) {formatEthDisplay(order.discount)} ETH</dd>
          </div>
          <div className="flex justify-between">
            <dt>Taxa de rede</dt>
            <dd>{formatEthDisplay(order.networkFee)} ETH</dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd className="text-orange">{formatEthDisplay(order.total)} ETH</dd>
          </div>
        </dl>

        <p className="mt-5 text-center text-muted-foreground">
          Transação confirmada na {network}. A propriedade foi transferida para sua carteira
          conectada e registrada na rede. (Simulação: nenhuma blockchain real foi usada.)
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {order.explorerUrl ? (
            <Button asChild>
              <a href={order.explorerUrl} target="_blank" rel="noopener noreferrer">
                Ver no Etherscan<span className="sr-only"> (abre em nova aba; link simulado)</span>
              </a>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link to="/">Continuar explorando</Link>
          </Button>
        </div>
      </section>
      <div aria-hidden="true" className="h-2 bg-orange-detail" />
    </article>
  )
}
