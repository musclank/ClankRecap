# ClankOHM Launch Configuration

Status: PRE-LAUNCH DRAFT — no token or pool has been deployed.

## Agreed token parameters

- Name: ClankOHM
- Symbol: cOHM
- Network: Base (chain ID 8453)
- Launch standard: Clanker v5
- Launch supply: 1,000,000,000 cOHM (factory launch supply)
- Distribution: public launch through Clanker
- Separate team/treasury token allocation: none
- Buy tax: 2%
- Sell tax: 2%
- Creator/dev buy: none planned

## Important correction: quote token / pool

The previously discussed CLANKER token address
`0x1bc0c42215582d5A085795f4baDbaC3ff36d1Bcb`
must NOT be treated as a supported Clanker v5 quote token or a pool address.

Current Clanker v5 SDK documentation lists Base quote tokens as ETH and USDC. Therefore the launch pair is NOT finalized. Choose ETH or USDC only after checking the live Clanker deploy form / factory quote-token registry immediately before launch. Do not build a CLANKER pair assumption into the swap page.

## Settings requiring confirmation before launch

- Quote token: pending user choice (ETH or USDC, subject to live registry check).
- Anti-snipe: Clanker deploy form defaults to ON; user has not approved changing it. Confirm explicitly before signing.
- Reward recipient: default connected wallet; confirm intended recipient address and percentages. Creator rewards are fee proceeds, not a reserved token-supply allocation.
- Tax allocation: current draft assigns 100% of the creator share to creator reward funds; no holder dividends, burn, or integrator allocation unless user chooses otherwise.
- Metadata editability: verify desired setting in the final deploy form.
- Image, description, website, and X metadata: verify final values before signing.

## Safety / launch checklist

1. Re-read current Clanker v5 policy and supported quote tokens.
2. Confirm name, symbol, image, metadata, 1B supply, 2% buy tax, 2% sell tax.
3. Confirm anti-snipe setting and reward recipient(s).
4. Simulate / preview tax configuration where supported.
5. Review the exact wallet transaction and predicted token address.
6. Deploy only after explicit user approval.
7. Verify token and pool on BaseScan and Clanker before enabling live swap UI.

Never invent or prefill a token contract address, pool ID, live price, quote, or liquidity value before on-chain verification.
