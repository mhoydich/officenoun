# Western language wording notes

The six phrases below are the final wording in each file. The English readings are literal explanations, not alternative website copy. Notes record the keys that needed judgment or a workaround for fixed placeholders.

## pl — Polish

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Kolejny dzień w biurze | Another day in the office |
| On paper | Na papierze | On paper |
| Money in it | W pulach | In the pools |
| Without bots | Bez botów | Without bots |
| What you’d get | Ile dostaniesz | How much you will get |
| It promises nothing | Niczego nie obiecuje | It promises nothing |

`floor.inside`: I chose “W pulach” (“in the pools”) over a literal “money in it,” which is vague in Polish. The amount underneath supplies “money.” `home.clock` uses a city label because a supplied city name cannot safely be put into the Polish locative case. `floor.traded_times` uses multiplication wording, and other count strings use labels, to work with 0, 1 and larger numbers. `floor.get` uses the ordinary Polish future under the conditional sale heading; it is the proceeds of that hypothetical sale.

## de — German

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Wieder ein Tag im Büro | Another day in the office, again |
| On paper | Auf dem Papier | On paper |
| Money in it | Geld darin | Money in it |
| Without bots | Ohne Bots | Without bots |
| What you’d get | Was du bekommen würdest | What you would receive |
| It promises nothing | Er verspricht nichts | It promises nothing |

`home.title`: “Wieder” carries the small sigh without making it sound like a complaint about the job. `floor.gone`: “Verlust” means “loss”; here it is the shortfall on sale, not a claim about loss since purchase. `floor.bundle` spells out that this trade belongs to the simultaneous group, with its size as a separate count.

## nl — Dutch

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Weer een dag op kantoor | Another day at the office, again |
| On paper | Op papier | On paper |
| Money in it | Geld erin | Money in it |
| Without bots | Zonder bots | Without bots |
| What you’d get | Wat je zou krijgen | What you would get |
| It promises nothing | Hij belooft niets | It promises nothing |

`floor.inside`: “Geld erin” is deliberately plain; “pools” remains in the definition so this cannot be confused with market cap. `home.lookup` needed a rewrite to avoid the clumsy repeated “op” of a literal lookup instruction. `floor.def_get` uses “prijsopgave,” a price quote, rather than wording that implies a guaranteed sale.

## fr — French

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Encore une journée au bureau | Another day at the office |
| On paper | Sur le papier | On paper |
| Money in it | Liquidité | Liquidity |
| Without bots | Sans bots | Without bots |
| What you’d get | Ce que vous toucheriez | What you would receive |
| It promises nothing | Il ne promet rien | It promises nothing |

`floor.inside`: a literal “argent dedans” sounded translated, so I chose the familiar trading label “Liquidité.” `floor.by_paper` uses “Plus grosse capi” (“largest market cap”) to fit a short control; “capitalisation” is written out in the explanation. `home.desk`: “bureaux” can mean desks or offices, but choosing one and sitting down establishes the desk meaning. `home.clock` uses a city label to avoid incorrect prepositions with names that include an article.

## es — Neutral Latin American Spanish

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Un día más en la oficina | One more day in the office |
| On paper | En papel | On paper |
| Money in it | Liquidez | Liquidity |
| Without bots | Sin bots | Without bots |
| What you’d get | Cuánto recibirías | How much you would receive |
| It promises nothing | No promete nada | It promises nothing |

`floor.wallet`: “billetera” is the everyday Latin American choice here. `floor.inside` uses “Liquidez”; the definition still says exactly what is counted. `home.clock` avoids “son las” because the supplied time could be one o’clock. `floor.traded_times` uses multiplication wording so it does not produce “1 veces.”

## pt — Brazilian Portuguese

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Mais um dia no escritório | One more day in the office |
| On paper | No papel | On paper |
| Money in it | Liquidez | Liquidity |
| Without bots | Sem bots | Without bots |
| What you’d get | Quanto você receberia | How much you would receive |
| It promises nothing | Ela não promete nada | It promises nothing |

`home.floor` and `floor.title`: “pregão” names the trading floor naturally in Brazilian Portuguese. `floor.ours`: “nunca saiu do lugar” (“never got anywhere”) preserves the quiet admission that most coins never got going. `floor.rest` specifies dollar cents, taking the currency from the dollar-based trading interface; plain “centavos” could otherwise suggest reais. `home.clock` uses labels to avoid both city-article and one-o’clock agreement problems.

## it — Italian

| English phrase | Chosen wording | Literal English reading |
| --- | --- | --- |
| Another day at the office | Un altro giorno in ufficio | Another day in the office |
| On paper | Sulla carta | On paper |
| Money in it | Liquidità | Liquidity |
| Without bots | Senza bot | Without bots |
| What you’d get | Quanto riceveresti | How much you would receive |
| It promises nothing | Non promette nulla | It promises nothing |

`floor.inside`: “Liquidità” is shorter and more natural here than a literal “money inside.” `floor.rest` specifies dollar cents because plain “centesimi” could suggest euros in this interface. Percentage strings avoid a fixed “il” before the placeholder: Italian needs a different article for numbers such as 1 and 8. `home.clock` uses labels so the wording works with one o’clock and city names containing articles.
