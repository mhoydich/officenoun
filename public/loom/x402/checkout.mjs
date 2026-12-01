import { RECEIPT_ENDPOINT, getLiveQuote, recoverReceipt, PaymentPreflightError, submitPayment } from './pointcast.mjs';
import { createWalletDiscovery, watchBuyerWallet, connectBuyerWallet, checkBuyerWallet, signBuyerPayment } from './wallet.mjs';
import { paidCheckoutAvailable } from './checkout-release.mjs';
import { createPaymentState } from './payment-state.mjs';

const EXPLORER = 'https://explorer.etherlink.com/tx/';
const WALLET_MESSAGES = {
  'select-a-wallet': 'Select a wallet before connecting.',
  'switch-wallet-to-etherlink': 'Switch your wallet to Etherlink Mainnet, then check it again.',
  'wallet-account-unavailable': 'Unlock your wallet and select an account.',
  'wallet-changed': 'Your wallet account or network changed. Check it again to continue.',
  'wallet-events-unavailable': 'This wallet cannot report account changes. Try a different browser wallet.',
  'wallet-funds-unavailable': 'Could not check your Etherlink balance and Permit2 allowance. Try again.',
  'insufficient-usdc-balance': 'Your wallet needs enough USDC on Etherlink to cover the total.',
  'insufficient-permit2-allowance': 'Your USDC allowance for Permit2 is below the total. See the wallet setup guide.',
  'wallet-request-rejected': 'You declined the wallet request. You can try again when ready.',
  'payment-quote-expired': 'The quote expired. Review the latest total before continuing.',
  'payment-window-too-short': 'The authorization expired before submission. You can try again.',
  'payment-terms-mismatch': 'PointCast payment terms changed. Review the latest quote before continuing.',
  'unsupported-wallet-signature': 'This wallet returned an unsupported signature. Try a different browser wallet.',
  'purchase-cancelled': 'The wallet changed before the payment was sent. Check it again to continue.',
  'checkout-storage-unavailable': 'Checkout needs browser storage to recover an interrupted payment.',
  'checkout-storage-invalid': 'Payment recovery data could not be read. Check past wallet activity before paying again.',
  'checkout-storage-conflict': 'Different payment records were found. Check past wallet activity before paying again.',
  'checkout-lock-unavailable': 'Use a browser that can coordinate checkout across tabs.',
  'checkout-tab-busy': 'Checkout is already open in another tab. Finish it there first.',
  'wallet-request-failed': 'The wallet could not complete your request. Check it again to continue.',
};

export function createCheckoutDesk({ setFacts, refreshQuote }) {
  const find = (id) => document.getElementById('checkout-' + id);
  const checkout = document.getElementById('checkout');
  const terms = find('terms');
  const chooser = find('choice');
  const select = find('wallets');
  const account = find('account');
  const change = find('change');
  const connect = find('connect');
  const pay = find('pay');
  const recheck = find('recheck');
  const status = find('status');
  const result = find('result');
  const resultTitle = find('result-title');
  const resultFacts = find('result-facts');
  const explorer = find('explorer');
  const receiptJson = find('receipt-json');
  const download = find('download');
  const track = find('track');
  const startAnother = find('new');

  let quote;
  let lastTerms;
  let selectedWallet;
  let wallet;
  let payer;
  let unwatch;
  let ready = false;
  let busy = false;
  let signing;
  let activity = '';
  let notice = '';
  let saved;
  let storageError = '';
  let writtenOnlyInMemory = false;
  let signedReceipt;
  let receiptCooldown = null;
  const paymentState = createPaymentState(window);

  function syncSaved() {
    if (writtenOnlyInMemory) return;
    try {
      saved = paymentState.read();
      storageError = '';
      if (signedReceipt?.id !== saved?.id) signedReceipt = undefined;
    } catch (error) {
      storageError = WALLET_MESSAGES[error?.message] || WALLET_MESSAGES['checkout-storage-unavailable'];
    }
  }

  function render() {
    const paymentsEnabled = paidCheckoutAvailable();
    checkout.hidden = !paymentsEnabled && !saved;
    terms.hidden = !quote;
    if (quote) {
      find('total').textContent = quote.amount + ' USDC';
      find('recipient').textContent = quote.payTo;
    }

    chooser.hidden = !paymentsEnabled || Boolean(wallet || saved || !select.options.length);
    select.disabled = busy;
    account.hidden = !paymentsEnabled || !wallet || Boolean(saved);
    change.disabled = busy;
    if (wallet) {
      find('wallet-name').textContent = wallet.name;
      find('payer').textContent = payer || 'Account not connected';
    }

    connect.hidden = !paymentsEnabled || Boolean(saved || payer);
    connect.disabled = !quote || busy || !select.value || Boolean(storageError);
    recheck.hidden = !paymentsEnabled || !payer || ready || Boolean(saved);
    recheck.disabled = !quote || busy;
    pay.hidden = !paymentsEnabled || !payer || Boolean(saved);
    pay.disabled = !ready || !quote || busy || Boolean(storageError);
    pay.textContent = quote ? 'Pay ' + quote.amount + ' USDC' : 'Pay';

    const verified = saved?.status === 'verified';
    result.hidden = !saved;
    if (saved) {
      result.dataset.state = saved.status;
      resultTitle.textContent = verified ? 'Verified PointCast receipt'
        : saved.status === 'pending' ? 'Payment pending' : 'Payment status unknown';
      setFacts(resultFacts, [
        ['Amount', verified ? saved.amount + ' USDC' : null],
        ['Transaction', saved.tx],
        ['Receipt ID', verified ? saved.id : null],
      ]);
      explorer.hidden = !saved.tx;
      if (saved.tx) explorer.href = EXPLORER + saved.tx;
      receiptJson.hidden = !verified || !saved.tx;
      if (verified && saved.tx) receiptJson.href = RECEIPT_ENDPOINT + '/' + saved.tx;
      download.hidden = !verified || signedReceipt?.id !== saved.id;
      track.hidden = !saved.tx || verified;
      track.disabled = busy || receiptCooldown?.tx === saved.tx;
      startAnother.hidden = !verified || !paymentsEnabled;
      startAnother.disabled = busy;
    }

    if (activity || notice || storageError) {
      status.textContent = activity || notice || storageError;
    } else if (saved) {
      status.textContent = verified ? 'PointCast verified the receipt signature.'
        : saved.tx ? 'Check this transaction before making another payment.'
          : 'The request may have settled. Check your wallet activity on Etherlink before making another payment.';
    } else if (!select.options.length) {
      status.textContent = 'No compatible browser wallet found. You can still try the practice checkout.';
    } else if (!quote) {
      status.textContent = 'Waiting for a live PointCast quote.';
    } else {
      status.textContent = ready ? 'Wallet ready. Approve the exact amount when prompted.'
        : payer ? 'Check your wallet to continue.' : 'Connect your wallet to check its USDC balance and allowance.';
    }
  }

  function showWallets(discovered) {
    const options = discovered.map(({ uuid, name }) => new Option(name, uuid));
    if (discovered.length > 1) {
      const prompt = new Option('Choose a wallet', '');
      prompt.disabled = true;
      options.unshift(prompt);
    }
    select.replaceChildren(...options);
    if (discovered.some(({ uuid }) => uuid === selectedWallet)) select.value = selectedWallet;
    else select.value = discovered.length === 1 ? discovered[0].uuid : '';
    render();
  }

  function setWallet(next) {
    const cleanup = next && watchBuyerWallet(next, () => {
      ready = false;
      signing?.abort();
      if (!saved) notice = WALLET_MESSAGES['wallet-changed'];
      render();
    });
    unwatch?.();
    unwatch = cleanup;
    wallet = next;
    payer = undefined;
    ready = false;
  }

  function showError(error) {
    notice = Object.hasOwn(WALLET_MESSAGES, error?.message)
      ? WALLET_MESSAGES[error.message]
      : 'Could not continue checkout. Check the quote and try again.';
    if (['payment-quote-expired', 'payment-window-too-short'].includes(error?.message) && quote) void refreshQuote();
  }

  function start(text) {
    busy = true;
    notice = '';
    activity = text;
    render();
  }

  function finish() {
    busy = false;
    activity = '';
    syncSaved();
    render();
  }

  async function inspect() {
    if (!wallet || !payer || !quote) return;
    const reviewed = quote;
    const controller = new AbortController();
    signing = controller;
    await checkBuyerWallet({ wallet, quote: reviewed, expectedAccount: payer, signal: controller.signal });
    ready = !controller.signal.aborted && quote === reviewed;
  }

  syncSaved();
  if (saved) {
    // Move a prior preview's tab-local attempt into shared recovery on first visit.
    void paymentState.runExclusive(() => {}).then(() => {
      syncSaved();
      render();
    }, () => {});
  }
  paymentState.subscribe(() => {
    if (!busy) {
      syncSaved();
      render();
    }
  });
  const discovery = paidCheckoutAvailable() ? createWalletDiscovery(window, showWallets) : null;
  showWallets(discovery?.wallets() ?? []);

  select.addEventListener('change', () => {
    selectedWallet = select.value;
    notice = '';
    render();
  });

  connect.addEventListener('click', async () => {
    if (!paidCheckoutAvailable() || busy || saved || storageError || !quote || !select.value) return;
    start('Connecting to your wallet…');
    try {
      await paymentState.runExclusive(async (lockedState) => {
        if (lockedState.read()) return;
        setWallet(discovery.select(select.value));
        ({ payer } = await connectBuyerWallet(wallet));
        activity = 'Checking balance and Permit2 allowance…';
        render();
        await inspect();
      });
    } catch (error) {
      if (!payer) setWallet(undefined);
      showError(error);
    } finally {
      signing = undefined;
      finish();
    }
  });

  change.addEventListener('click', () => {
    if (busy || saved) return;
    setWallet(undefined);
    notice = '';
    render();
    select.focus();
  });

  recheck.addEventListener('click', async () => {
    if (!paidCheckoutAvailable() || busy || saved || !quote || !payer) return;
    start('Checking balance and Permit2 allowance…');
    try {
      await paymentState.runExclusive(async (lockedState) => {
        if (!lockedState.read()) await inspect();
      });
    } catch (error) {
      if (error?.message === 'wallet-changed') setWallet(undefined);
      showError(error);
    } finally {
      signing = undefined;
      finish();
    }
  });

  function rememberResult(lockedState, original, payment) {
    const { receipt, ...summary } = payment;
    signedReceipt = receipt;
    saved = { ...original, ...summary };
    try {
      lockedState.write(saved);
    } catch (error) {
      // Keep the result visible here. The attempt marker still blocks fresh payments.
      writtenOnlyInMemory = true;
      showError(error);
    }
  }

  pay.addEventListener('click', async () => {
    if (!paidCheckoutAvailable() || busy || saved || storageError || !quote || !ready) return;
    const reviewed = quote;
    const controller = new AbortController();
    signing = controller;
    start('Checking that the price is still current…');
    try {
      await paymentState.runExclusive(async (lockedState) => {
        if (lockedState.read() || !paidCheckoutAvailable()) return;
        const current = await getLiveQuote({ signal: AbortSignal.timeout(12_000) });
        if (current.encoded !== reviewed.encoded || quote !== reviewed) {
          if (quote === reviewed) void refreshQuote();
          throw new Error('payment-terms-mismatch');
        }
        if (controller.signal.aborted) throw new Error('purchase-cancelled');
        updateQuote(current);
        activity = 'Approve the amount in your wallet…';
        render();
        const authorization = await signBuyerPayment({
          wallet, quote: current, expectedAccount: payer, signal: controller.signal,
        });
        if (controller.signal.aborted || quote !== current || !paidCheckoutAvailable()) throw new Error('purchase-cancelled');
        const expected = { payer: authorization.payer, payTo: current.payTo, amountUnits: current.amountUnits };
        const recovery = { status: 'unknown', tx: null, expected };
        lockedState.write(recovery);
        saved = recovery;
        signing = undefined;
        activity = 'Submitting payment and checking the receipt…';
        render();

        try {
          const payment = await submitPayment({
            paymentSignature: authorization.paymentSignature, quote: current, payer: authorization.payer,
            signal: AbortSignal.timeout(25_000),
          });
          if (payment.status === 'not-submitted') {
            lockedState.clear();
            saved = null;
            notice = 'PointCast declined the request before submitting a transaction. You can try again.';
          } else {
            rememberResult(lockedState, recovery, payment);
          }
        } catch (error) {
          if (error instanceof PaymentPreflightError) {
            lockedState.clear();
            saved = null;
          }
          throw error;
        }
      });
    } catch (error) {
      ready = false;
      if (!saved) showError(error);
    } finally {
      signing = undefined;
      finish();
    }
  });

  track.addEventListener('click', async () => {
    if (busy || !saved?.tx || saved.status === 'verified' || receiptCooldown?.tx === saved.tx) return;
    const tx = saved.tx;
    start('Checking this transaction for a verified receipt…');
    try {
      await paymentState.runExclusive(async (lockedState) => {
        const current = lockedState.read();
        if (current?.tx !== tx || current.status === 'verified') return;
        const payment = await recoverReceipt(tx, {
          expectedPayment: current.expected, signal: AbortSignal.timeout(15_000),
        });
        if (payment.status === 'verified') {
          rememberResult(lockedState, current, payment);
        } else if (payment.status === 'pending') {
          const cooldown = { tx };
          receiptCooldown = cooldown;
          setTimeout(() => {
            if (receiptCooldown === cooldown) {
              receiptCooldown = null;
              render();
            }
          }, payment.retryAfter * 1_000);
          notice = 'PointCast is waiting for Etherlink confirmation. Check the receipt again shortly.';
          if (current.status !== 'pending') rememberResult(lockedState, current, { status: 'pending', tx });
        } else {
          notice = 'No matching verified receipt yet. Check the transaction on Etherlink.';
        }
      });
    } catch (error) {
      notice = WALLET_MESSAGES[error?.message] ?? 'Could not verify this receipt yet. Check the transaction on Etherlink.';
    } finally {
      finish();
    }
  });

  startAnother.addEventListener('click', async () => {
    if (!paidCheckoutAvailable() || busy || saved?.status !== 'verified' || writtenOnlyInMemory) return;
    const tx = saved.tx;
    start('Getting ready for another checkout…');
    try {
      await paymentState.runExclusive((lockedState) => {
        const current = lockedState.read();
        if (current?.tx !== tx || current.status !== 'verified') return;
        lockedState.clear();
        saved = null;
        signedReceipt = undefined;
        ready = false;
      });
    } catch (error) {
      showError(error);
    } finally {
      finish();
    }
  });

  download.addEventListener('click', () => {
    if (saved?.status !== 'verified' || signedReceipt?.id !== saved.id) return;
    const blob = new Blob([JSON.stringify(signedReceipt, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pointcast-' + saved.id + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  });

  function updateQuote(next) {
    if (next) {
      if (lastTerms && next.encoded !== lastTerms) ready = false;
      lastTerms = next.encoded;
    }
    quote = next;
    render();
  }

  return updateQuote;
}
