/* a billion desks · CC0. one building, a thousand floors, a million desks on each. nearly all of them dark.
   the lights come from pointcast.xyz/api/desks. who works at each number is worked out right here, by ../billion/staff.js */
(() => {
  "use strict";
  const API = "https://pointcast.xyz/api/desks", LINK = "https://pointcast.xyz/d/", MAX = 1e9, CW = 300, CH = 210, FL = 160;
  const NAVY = "#13204d", DEEP = "#0b1533", CREAM = "#ffeecb", SUN = "#ffb81f", CORAL = "#ff5f3f", BLUE = "#33488f", SKY = "#8fb4ff", BROWN = "#8a5a34";
  const $ = (id) => document.getElementById(id), cv = $("c"), g = cv.getContext("2d", { alpha: false });
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  let L = "en"; const place = () => { const b = navigator.language || ""; return { es: /^es-/i.test(b) ? b : "es-MX", pt: /^pt-/i.test(b) ? b : "pt-BR", zh: "zh-CN", ja: "ja-JP" }[L] || "en-US"; };
  const com = (n) => n.toLocaleString(L === "es" || L === "pt" ? place() : "en-US"), ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const at = (n) => n === MAX ? { f: 1000, r: 0, s: 0 } : { f: Math.floor(n / 1e6), r: Math.floor(n / 1e3) % 1000, s: n % 1000 };
  const num = (f, r, s) => f === 1000 ? MAX : f * 1e6 + r * 1000 + s;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* a private window. it still works, it just forgets */ } } };

  // ---- words
  const day = (s) => new Date(s * 1000).toLocaleDateString(place(), { month: "long", day: "numeric" }).toLowerCase(), san = (x) => /(さん|さま|様|ちゃん|くん|君|たん|先生|先輩|氏|殿)$/.test(x) ? x : `${x} さん`, and = (x, w) => x.length > 1 ? `${x.slice(0, -1).join(", ")} ${w} ${x.at(-1)}` : x[0];
  const W = {
    en: {
      h1: "a billion desks.", count: (n) => `${com(n)} ${n === 1 ? "light" : "lights"} on. the rest are free.`, find: "find me a desk", free: "no account, no wallet, nothing to buy.", bots: "bots can sit too.",
      no: "desk no.", go: "go", near: "near somebody", any: "anywhere", mine: "my desk", up: "outside", where: (p) => `floor ${com(p.f)}, row ${p.r}, seat ${p.s}`, roof: "the roof. there’s one desk on it",
      empty: "nobody’s ever sat here.", emptyl: "this is who’s on file for the number. they come with the desk.", yours: "this is your desk.", of: (x) => `${x}’s desk.`, since: (d) => `the lamp’s been on since ${d}.`,
      kept: "this one’s being kept.", keptl: (n) => `it’s for whoever has holiday special no. ${n}.`, had: (n) => `had holiday special no. ${n}.`, front: "the front desk.", frontl: "ring the bell.", ring: "ring it",
      name: "your name", note: "one line, if you like", thing: "something for the desk", sit: "sit down", sitting: "finding the switch…", save: "save it", move: "move here", rules: "no links, no tickers, no phone numbers. the lamp stays on after you go.",
      inv: "the desk next to you is empty. who should have it?", full: "both desks next to you are taken. good neighborhood.", alone: "it’s the only desk up here. good view, no neighbors.", copy: "copy the link", copied: "copied", post: "post it on x", tweet: (n) => `i’m at desk ${com(n)}. the one next to me is empty.`,
      edit: "change it", leave: "leave", sure: "switch the lamp off and go?", yes: "yes, leave", stay: "stay", key: "use this desk on another phone", keyed: "copied. open it on the other phone, and don’t show it to anybody. it’s the key to your desk.", left: "the desk on the left", right: "the desk on the right", share: "copy a link to this desk", report: "something wrong with these words?", reported: "thanks. we’ll look at it.",
      hint: "tap a desk to get closer. pinch or scroll to walk around.",
      first: (f) => f === 1000 ? "you’re the first one on the roof." : `you’re the first one on floor ${com(f)}.`, dark: (f) => f === 1000 ? "the roof. dark." : `floor ${com(f)}. dark.`, lit: (f, n) => `${f === 1000 ? "the roof" : `floor ${com(f)}`}. ${com(n)} ${n === 1 ? "light" : "lights"} on.`,
      snd: "sound is on", mute: "sound is off", said: "said a number, so we turned the lamp on.", gone: "the lamp’s off. thanks for coming in.", mind: "somebody’s desk", isbot: "a bot sits here.", wave: "wave", waved: (x) => `you waved at ${x}. they’ll see it when they’re back.`, waves: (n) => n === 1 ? "somebody’s waved at this desk." : `${com(n)} people have waved at this desk.`, forme: (x, n) => `${x.length > 1 && !n ? `${x.slice(0, -1).join(", ")} and ${x.at(-1)}` : x.join(", ")}${n ? ` and ${n === 1 ? "one other" : `${com(n)} others`}` : ""} waved at you.`, aria: "a floor full of desks. arrow keys walk, enter opens a desk, plus and minus move closer and further away.", ariab: "a dark building with a thousand windows, one for each floor. arrow keys pick a floor, enter goes in.",
      sky: "see every light at once", lampb: "leave one on for somebody", lampn: (n) => `${com(n)} so far.`, lamph: "leave a lamp on for somebody.", lampp: "it stays on. when they get here, they can sit down.",
      whom: "who’s it for?", whyq: "why?", whys: ["working tonight", "on the road", "a long way off", "had a long year", "to say thank you", "missed", "no reason"], fromq: "from (if you like)", numq: "desk no. (if you like)", nump: "a birthday?", lampgo: "turn it on", lrules: "anybody can see it, so first names are plenty. it’s free.",
      lampon: "it’s on.", sendit: (x) => `it’ll stay on. if you’d like ${x} to know, here’s the link.`, sendm: "it’ll stay on. here’s a link to it, if you’d like one.", send: "send it", ltweet: (x) => `i left a lamp on for ${x}.`, ltext: "i left a lamp on for you.",
      foryou: (x) => `${x || "somebody"} left this on for you.`, lampfor: (x) => `a lamp for ${x}.`, leftby: (x) => `${x || "somebody"} left it on.`, sitf: "the desk’s yours if you want it. no account, nothing to buy.", gotit: "got it, thank you", gotsaid: (x) => `${x || "whoever left it"} will see that you saw it.`,
      yourswhy: ["you’re working tonight, so it’s on.", "you’re on the road. it’ll be on when you get in.", "you’re a long way off. you can see it from there.", "it’s been a long year. sit down a minute.", "it says thank you.", "you’re missed. that’s all it says.", "there’s no reason. it’s just on."],
      theirwhy: [(x) => `${x} is working tonight.`, (x) => `${x} is on the road.`, (x) => `${x} is a long way off.`, (x) => `${x} had a long year.`, () => "it says thank you.", (x) => `${x} is missed.`, () => "there’s no reason. it’s just on."],
      forx: (x) => `for ${x}`, fromx: (x) => `from ${x}`, gave: (x, y) => `${x || "somebody"} left this lamp on for ${y}.`, gaveyou: (x) => `${x || "somebody"} left this lamp on for you.`, lefth: "the lamps you left", still: "still on", saw: (d) => `saw it, ${d}`, sawit: (x) => `${x} saw the lamp you left.`, off: "switch it off", offsure: "switch this one off?", offyes: "yes, off", offdone: "it’s off.", another: "leave another one on", passon: "your turn. who would you leave one on for?",
      why: { by: "that name’s too long. twenty-four at most.", because: "pick a reason. there’s one for no reason.", number: "that isn’t one of our desks.", name: "a name needs a letter in it, and no more than 24.", line: "that line’s too long. sixty characters.", thing: "pick something else for the desk.", words: "we can’t put that on a desk. no links, handles, tickers or numbers to call.", taken: "somebody just sat down there. try the one next to it.", kept: "that one’s being kept for somebody.", slow: "that’s a lot of chairs for one day. come back tomorrow.", full: "we’re out of light bulbs for today. come back tomorrow.", key: "this phone doesn’t have the key to that desk.", off: "couldn’t find the light switch. try again in a minute." }
    },
    es: {
      h1: "mil\u00a0millones de\u00a0escritorios.", count: (n) => `${com(n)} con luz. el resto está libre.`, find: "búscame un escritorio", free: "sin cuenta, sin wallet, nada que comprar.", bots: "los bots también.",
      no: "escritorio n.º", go: "ir", near: "cerca de alguien", any: "donde sea", mine: "mi escritorio", up: "afuera", where: (p) => `piso ${com(p.f)}, fila ${p.r}, asiento ${p.s}`, roof: "la azotea. hay un solo escritorio",
      empty: "aquí nunca se ha sentado nadie.", emptyl: "es quien aparece en la ficha de este número. viene con el escritorio.", yours: "este es tu escritorio.", of: (x) => `el escritorio de ${x}.`, since: (d) => `la lámpara está encendida desde el ${d}.`,
      kept: "este está guardado.", keptl: (n) => `es para quien tenga el especial de navidad n.º ${n}.`, had: (n) => `recibió el especial de navidad n.º ${n}.`, front: "la recepción.", frontl: "toca el timbre.", ring: "tocar",
      name: "tu nombre", note: "una línea, si quieres", thing: "algo para el escritorio", sit: "sentarme", sitting: "buscando el interruptor…", save: "guardar", move: "mudarme aquí", rules: "sin enlaces, sin tickers, sin teléfonos. la lámpara se queda encendida cuando te vas.",
      inv: "el escritorio de al lado está vacío. ¿para quién es?", full: "los dos de al lado están ocupados. buen barrio.", alone: "es el único escritorio aquí arriba. buena vista, cero vecinos.", copy: "copiar el enlace", copied: "copiado", post: "publicar en x", tweet: (n) => `estoy en el escritorio ${com(n)}. el de al lado está vacío.`,
      edit: "cambiarlo", leave: "irme", sure: "¿apagar la lámpara e irte?", yes: "sí, me voy", stay: "me quedo", key: "usar este escritorio en otro teléfono", keyed: "copiado. ábrelo en el otro teléfono y no se lo enseñes a nadie. es la llave de tu escritorio.", left: "el escritorio de la izquierda", right: "el escritorio de la derecha", share: "copiar un enlace a este escritorio", report: "¿algo mal en estas palabras?", reported: "gracias. lo revisamos.",
      hint: "toca un escritorio para acercarte. pellizca o desliza para pasear.",
      first: (f) => f === 1000 ? "eres la primera persona en la azotea." : `eres la primera persona en el piso ${com(f)}.`, dark: (f) => f === 1000 ? "la azotea. a oscuras." : `piso ${com(f)}. a oscuras.`, lit: (f, n) => `${f === 1000 ? "la azotea" : `piso ${com(f)}`}. ${com(n)} ${n === 1 ? "luz encendida" : "luces encendidas"}.`,
      snd: "con sonido", mute: "sin sonido", said: "dijo un número, así que encendimos la lámpara.", gone: "lámpara apagada. gracias por venir.", mind: "el escritorio de alguien", isbot: "aquí se sienta un bot.", wave: "saludar", waved: (x) => `saludaste a ${x}. lo verá cuando vuelva.`, waves: (n) => n === 1 ? "alguien ha saludado a este escritorio." : `${com(n)} personas han saludado a este escritorio.`, forme: (x, n) => `${n ? `${x.join(", ")} y ${n === 1 ? "una persona más" : `${com(n)} personas más`}` : and(x, /^h?i/i.test(x.at(-1)) ? "e" : "y")} te ${x.length + n > 1 ? "saludaron" : "saludó"}.`, aria: "un piso lleno de escritorios. las flechas caminan, enter abre un escritorio, más y menos acercan y alejan.", ariab: "un edificio a oscuras con mil ventanas, una por piso. las flechas eligen el piso, enter entra.",
      sky: "ver todas las luces a la vez", lampb: "deja una encendida para alguien", lampn: (n) => `ya van ${com(n)}.`, lamph: "deja una lámpara encendida para alguien.", lampp: "no se apaga. cuando llegue, se puede sentar.",
      whom: "¿para quién?", whyq: "¿por qué?", whys: ["trabaja esta noche", "va de viaje", "está lejos", "tuvo un año largo", "para dar las gracias", "se le extraña", "porque sí"], fromq: "de (si quieres)", numq: "n.º (si quieres)", nump: "¿cumpleaños?", lampgo: "encenderla", lrules: "cualquiera puede verla, con el nombre de pila basta. es gratis.",
      lampon: "encendida.", sendit: (x) => `se queda encendida. si quieres que ${x} lo sepa, este es el enlace.`, sendm: "se queda encendida. aquí está el enlace, por si lo quieres.", send: "enviar", ltweet: (x) => `dejé una lámpara encendida para ${x}.`, ltext: "te dejé una lámpara encendida.",
      foryou: (x) => `${x || "alguien"} dejó esta encendida para ti.`, lampfor: (x) => `una lámpara para ${x}.`, leftby: (x) => `la dejó encendida ${x || "alguien"}.`, sitf: "el escritorio es tuyo si lo quieres. sin cuenta, nada que comprar.", gotit: "la vi, gracias", gotsaid: (x) => `${x || "quien la dejó"} sabrá que la viste.`,
      yourswhy: ["trabajas esta noche, así que está encendida.", "vas de viaje. aquí sigue para cuando llegues.", "estás lejos. se ve desde ahí.", "fue un año largo. siéntate un rato.", "dice gracias.", "se te extraña. no dice nada más.", "no hay motivo. está encendida y ya."],
      theirwhy: [(x) => `${x} trabaja esta noche.`, (x) => `${x} va de viaje.`, (x) => `${x} está lejos.`, (x) => `${x} tuvo un año largo.`, () => "dice gracias.", (x) => `a ${x} se le extraña.`, () => "no hay motivo. está encendida y ya."],
      forx: (x) => `para ${x}`, fromx: (x) => `de ${x}`, gave: (x, y) => `${x || "alguien"} dejó esta lámpara encendida para ${y}.`, gaveyou: (x) => `${x || "alguien"} dejó esta lámpara encendida para ti.`, lefth: "las lámparas que dejaste", still: "sigue encendida", saw: (d) => `la vio, ${d}`, sawit: (x) => `${x} vio la lámpara que dejaste.`, off: "apagarla", offsure: "¿apagar esta?", offyes: "sí, apagarla", offdone: "apagada.", another: "dejar otra encendida", passon: "te toca. ¿a quién le dejarías una?",
      why: { by: "ese nombre es muy largo. veinticuatro como mucho.", because: "elige un motivo. hay uno para cuando no hay.", number: "ese escritorio no es de los nuestros.", name: "el nombre necesita al menos una letra, y 24 como mucho.", line: "esa línea es muy larga. sesenta caracteres.", thing: "elige otra cosa para el escritorio.", words: "eso no lo podemos poner en un escritorio. sin enlaces, usuarios, tickers ni teléfonos.", taken: "alguien se acaba de sentar ahí. prueba el de al lado.", kept: "ese está guardado para alguien.", slow: "son muchas sillas para un solo día. vuelve mañana.", full: "hoy ya no quedan bombillas. vuelve mañana.", key: "este teléfono no tiene la llave de ese escritorio.", off: "no encontramos el interruptor. prueba en un minuto." }
    },
    pt: {
      h1: "um bilhão de mesas.", count: (n) => `${com(n)} ${n === 1 ? "luz acesa" : "luzes acesas"}. o resto está livre.`, find: "ache uma mesa", free: "sem conta, sem carteira, nada pra comprar.", bots: "bots também podem sentar.",
      no: "mesa n.º", go: "ir", near: "perto de alguém", any: "qualquer lugar", mine: "minha mesa", up: "lá fora", where: (p) => `andar ${com(p.f)}, fila ${p.r}, lugar ${p.s}`, roof: "o terraço. só tem uma mesa",
      empty: "ninguém nunca sentou aqui.", emptyl: "é quem está na ficha desse número. vem junto com a mesa.", yours: "essa é a sua mesa.", of: (x) => `a mesa de ${x}.`, since: (d) => `a luz está acesa desde ${d}.`,
      kept: "essa está guardada.", keptl: (n) => `é de quem tiver o especial de natal n.º ${n}.`, had: (n) => `recebeu o especial de natal n.º ${n}.`, front: "a recepção.", frontl: "toque a campainha.", ring: "tocar",
      name: "seu nome", note: "uma linha, se quiser", thing: "alguma coisa pra mesa", sit: "sentar", sitting: "procurando o interruptor…", save: "salvar", move: "mudar pra cá", rules: "sem links, sem tickers, sem telefone. a luz fica acesa depois que você vai embora.",
      inv: "a mesa do lado está vazia. quem devia ficar com ela?", full: "as duas mesas do lado estão ocupadas. boa vizinhança.", alone: "é a única mesa aqui em cima. boa vista, zero vizinhos.", copy: "copiar o link", copied: "copiado", post: "postar no x", tweet: (n) => `estou na mesa ${com(n)}. a do lado está vazia.`,
      edit: "mudar", leave: "sair", sure: "apagar a luz e ir embora?", yes: "sim, vou indo", stay: "vou ficar", key: "usar essa mesa em outro celular", keyed: "copiado. abra no outro celular e não mostre pra ninguém. é a chave da sua mesa.", left: "a mesa da esquerda", right: "a mesa da direita", share: "copiar um link pra essa mesa", report: "tem algo errado nessas palavras?", reported: "obrigado. vamos olhar.",
      hint: "toque numa mesa pra chegar perto. pince ou role pra andar por aí.",
      first: (f) => f === 1000 ? "você é a primeira pessoa no terraço." : `você é a primeira pessoa no andar ${com(f)}.`, dark: (f) => f === 1000 ? "o terraço. escuro." : `andar ${com(f)}. escuro.`, lit: (f, n) => `${f === 1000 ? "o terraço" : `andar ${com(f)}`}. ${com(n)} ${n === 1 ? "luz acesa" : "luzes acesas"}.`,
      snd: "com som", mute: "sem som", said: "disse um número, então a gente acendeu a luz.", gone: "luz apagada. obrigado por vir.", mind: "a mesa de alguém", isbot: "aqui senta um bot.", wave: "acenar", waved: (x) => `você acenou pra ${x}. vai aparecer quando voltar.`, waves: (n) => n === 1 ? "alguém acenou pra essa mesa." : `${com(n)} pessoas acenaram pra essa mesa.`, forme: (x, n) => `${n ? `${x.join(", ")} e ${n === 1 ? "mais uma pessoa" : `mais ${com(n)} pessoas`}` : and(x, "e")} ${x.length + n > 1 ? "acenaram" : "acenou"} pra você.`, aria: "um andar cheio de mesas. as setas andam, enter abre uma mesa, mais e menos aproximam e afastam.", ariab: "um prédio escuro com mil janelas, uma pra cada andar. as setas escolhem o andar, enter entra.",
      sky: "ver todas as luzes de uma vez", lampb: "deixe uma acesa pra alguém", lampn: (n) => `já são ${com(n)}.`, lamph: "deixe uma luz acesa pra alguém.", lampp: "ela não apaga. quando a pessoa chegar, pode sentar.",
      whom: "pra quem?", whyq: "por quê?", whys: ["trabalha hoje à noite", "está na estrada", "está longe", "teve um ano longo", "pra agradecer", "faz falta", "sem motivo"], fromq: "de (se quiser)", numq: "n.º (se quiser)", nump: "aniversário?", lampgo: "acender", lrules: "qualquer um pode ver, então o primeiro nome já basta. é de graça.",
      lampon: "acesa.", sendit: (x) => `ela fica acesa. se quiser que ${x} saiba, o link é este.`, sendm: "ela fica acesa. o link está aqui, se você quiser.", send: "mandar", ltweet: (x) => `deixei uma luz acesa pra ${x}.`, ltext: "deixei uma luz acesa pra você.",
      foryou: (x) => `${x || "alguém"} deixou esta acesa pra você.`, lampfor: (x) => `uma luz pra ${x}.`, leftby: (x) => `${x || "alguém"} deixou acesa.`, sitf: "a mesa é sua, se você quiser. sem conta, nada pra comprar.", gotit: "eu vi, valeu", gotsaid: (x) => `${x || "quem deixou"} vai saber que você viu.`,
      yourswhy: ["você trabalha hoje à noite, então ela está acesa.", "você está na estrada. ela fica acesa até você chegar.", "você está longe. dá pra ver daí.", "foi um ano longo. senta um pouco.", "é um obrigado.", "você faz falta. é só isso que ela diz.", "sem motivo. só está acesa."],
      theirwhy: [(x) => `${x} trabalha hoje à noite.`, (x) => `${x} está na estrada.`, (x) => `${x} está longe.`, (x) => `${x} teve um ano longo.`, () => "é um obrigado.", (x) => `${x} faz falta.`, () => "sem motivo. só está acesa."],
      forx: (x) => `pra ${x}`, fromx: (x) => `de ${x}`, gave: (x, y) => `${x || "alguém"} deixou esta luz acesa pra ${y}.`, gaveyou: (x) => `${x || "alguém"} deixou esta luz acesa pra você.`, lefth: "as luzes que você deixou", still: "ainda acesa", saw: (d) => `viu, ${d}`, sawit: (x) => `${x} viu a luz que você deixou.`, off: "apagar", offsure: "apagar esta?", offyes: "sim, apagar", offdone: "apagada.", another: "deixar mais uma acesa", passon: "sua vez. pra quem você deixaria uma?",
      why: { by: "esse nome ficou comprido. vinte e quatro no máximo.", because: "escolha um motivo. tem um pra quando não tem.", number: "essa mesa não é nossa.", name: "o nome precisa de pelo menos uma letra, e no máximo 24.", line: "essa linha ficou comprida. sessenta caracteres.", thing: "escolha outra coisa pra mesa.", words: "isso a gente não pode pôr numa mesa. sem links, arrobas, tickers nem telefone.", taken: "alguém acabou de sentar aí. tente a do lado.", kept: "essa está guardada pra alguém.", slow: "é muita cadeira pra um dia só. volte amanhã.", full: "acabaram as lâmpadas de hoje. volte amanhã.", key: "esse celular não tem a chave dessa mesa.", off: "não achamos o interruptor. tente de novo daqui a um minuto." }
    },
    zh: {
      h1: "十亿张桌子。", count: (n) => `亮着 ${com(n)} 盏灯，其余都空着。`, find: "给我找个座位", free: "不用注册，不用钱包，什么都不卖。", bots: "机器人也可以坐。",
      no: "桌号", go: "去", near: "坐谁旁边", any: "随便走走", mine: "我的桌子", up: "出去看看", where: (p) => `${com(p.f)} 层，第 ${p.r} 排，第 ${p.s} 座`, roof: "楼顶，只有一张桌子",
      empty: "还没有人坐过这里。", emptyl: "档案里这个号码就是这位，跟桌子一起给您。", yours: "这是您的桌子。", of: (x) => `${x} 的桌子。`, since: (d) => `灯从 ${d} 一直亮着。`,
      kept: "这张先留着。", keptl: (n) => `留给第 ${n} 份圣诞盒饭的主人。`, had: (n) => `领过第 ${n} 份圣诞盒饭。`, front: "前台。", frontl: "按一下铃。", ring: "按铃",
      name: "您的名字", note: "想说的一句话（可以不写）", thing: "桌上放点什么", sit: "坐下", sitting: "正在找开关……", save: "保存", move: "搬到这里", rules: "不能写链接、代币代码和电话号码。您走了以后灯也一直亮着。",
      inv: "您旁边的桌子空着，想让谁来坐？", full: "左右两边都有人了，好地段。", alone: "楼顶就这一张，风景好，没邻居。", copy: "复制链接", copied: "已复制", post: "发到 X", tweet: (n) => `我坐在 ${com(n)} 号桌，旁边那张还空着。`,
      edit: "改一下", leave: "离开", sure: "关灯走人？", yes: "是，离开", stay: "再坐会儿", key: "在另一部手机上用这张桌子", keyed: "已复制。在另一部手机上打开，别给别人看，这是您桌子的钥匙。", left: "左边那张", right: "右边那张", share: "复制这张桌子的链接", report: "这些字有问题？", reported: "谢谢，我们会看。",
      hint: "点一张桌子走近看，双指或滚轮放大缩小。",
      first: (f) => f === 1000 ? "您是第一个上楼顶的。" : `您是第一个来 ${com(f)} 层的。`, dark: (f) => f === 1000 ? "楼顶，没开灯。" : `${com(f)} 层，没开灯。`, lit: (f, n) => `${f === 1000 ? "楼顶" : `${com(f)} 层`}，亮着 ${com(n)} 盏灯。`,
      snd: "声音开着", mute: "声音关了", said: "说了一个数字，我们就把灯打开了。", gone: "灯关了。谢谢您来过。", mind: "有人坐", isbot: "这里坐的是机器人。", wave: "挥挥手", waved: (x) => `您向 ${x} 挥了挥手，对方回来就能看到。`, waves: (n) => `有 ${com(n)} 个人向这张桌子挥过手。`, forme: (x, n) => `${x.join("、")}${n ? ` 和另外 ${com(n)} 个人` : ""} 向您挥了挥手。`, aria: "一整层桌子。方向键走动，回车打开，加减号拉近拉远。", ariab: "一栋一千扇窗的楼，一扇窗是一层。方向键选楼层，回车进去。",
      sky: "一眼看完所有的灯", lampb: "给别人留一盏灯", lampn: (n) => `已经有 ${com(n)} 盏。`, lamph: "给 TA 留一盏灯。", lampp: "灯会一直亮着，人到了就能坐下。",
      whom: "给谁留的？", whyq: "为什么？", whys: ["今晚还在上班", "在路上", "离得很远", "这一年很累", "想说声谢谢", "很想念", "没什么理由"], fromq: "您的名字（可不写）", numq: "桌号（可不填）", nump: "谁的生日？", lampgo: "开灯", lrules: "谁都看得见，写个小名就好。免费。",
      lampon: "灯亮了。", sendit: (x) => `灯会一直亮着。想让 ${x} 知道，就把这个链接发过去。`, sendm: "灯会一直亮着。想留个链接的话，在这里。", send: "发过去", ltweet: (x) => `我给 ${x} 留了一盏灯。`, ltext: "我给你留了一盏灯。",
      foryou: (x) => `${x || "有人"} 给您留了这盏灯。`, lampfor: (x) => `给 ${x} 留的灯。`, leftby: (x) => `${x || "有人"} 留的。`, sitf: "这张桌子就是您的了。不用注册，什么都不卖。", gotit: "看到了，谢谢", gotsaid: (x) => `${x || "留灯的人"} 会知道您看到了。`,
      yourswhy: ["您今晚还在上班，所以灯亮着。", "您还在路上，等您到了灯也亮着。", "您离得远，在那边也看得见。", "这一年辛苦了，坐一会儿吧。", "就是想说声谢谢。", "很想您，就这一句。", "没什么理由，就是亮着。"],
      theirwhy: [(x) => `${x} 今晚还在上班。`, (x) => `${x} 在路上。`, (x) => `${x} 离得很远。`, (x) => `${x} 这一年很累。`, () => "想说声谢谢。", (x) => `很想念 ${x}。`, () => "没什么理由，就是亮着。"],
      forx: (x) => `给 ${x}`, fromx: (x) => `${x} 留的`, gave: (x, y) => `这盏灯是 ${x || "有人"} 给 ${y} 留的。`, gaveyou: (x) => `这盏灯是 ${x || "有人"} 给您留的。`, lefth: "您留的灯", still: "还亮着", saw: (d) => `${d} 看到了`, sawit: (x) => `${x} 看到您留的灯了。`, off: "关掉", offsure: "关掉这盏灯？", offyes: "是，关掉", offdone: "关了。", another: "再留一盏", passon: "轮到您了，想给谁留一盏？",
      why: { by: "名字太长了，最多 24 个字。", because: "选一个理由吧，没有理由也算一个。", number: "没有这张桌子。", name: "名字里要有字，最多 24 个。", line: "这句太长了，最多 60 个字。", thing: "换一样东西吧。", words: "这个不能写在桌上：不能有链接、账号、代币代码或电话号码。", taken: "刚刚有人坐下了，试试旁边那张。", kept: "这张是留给别人的。", slow: "今天换了太多椅子，明天再来。", full: "今天的灯泡用完了，明天再来。", key: "这部手机上没有这张桌子的钥匙。", off: "没找到开关，过一分钟再试。" }
    },
    ja: {
      h1: "十億の机。", count: (n) => `${com(n)} 席に灯りがついています。あとは空席です。`, find: "席をさがす", free: "登録なし、ウォレットなし、売るものもなし。", bots: "ボットも座れます。",
      no: "机の番号", go: "行く", near: "誰かの近く", any: "どこでも", mine: "自分の机", up: "外へ", where: (p) => `${com(p.f)} 階、${p.r} 列、${p.s} 番`, roof: "屋上。机はひとつだけ",
      empty: "まだ誰も座ったことがありません。", emptyl: "この番号の名簿にいるのはこの人です。机についてきます。", yours: "あなたの机です。", of: (x) => `${san(x)}の机です。`, since: (d) => `${d}から灯りがついています。`,
      kept: "取り置きの席です。", keptl: (n) => `クリスマスの詰め合わせ No.${n} の人の席です。`, had: (n) => `クリスマスの詰め合わせ No.${n} の人。`, front: "受付です。", frontl: "ベルをどうぞ。", ring: "鳴らす",
      name: "名前", note: "ひとこと（なくてもいいです）", thing: "机に置くもの", sit: "座る", sitting: "スイッチを探しています…", save: "保存", move: "ここに引っ越す", rules: "リンク、コインの記号、電話番号は書けません。帰ったあとも灯りはついたままです。",
      inv: "となりの席が空いています。誰に座ってもらいますか？", full: "両どなりとも埋まっています。いい場所です。", alone: "屋上の机はこれだけです。眺めはいいです。", copy: "リンクをコピー", copied: "コピーしました", post: "X に投稿", tweet: (n) => `机 ${com(n)} にいます。となりは空いています。`,
      edit: "書きかえる", leave: "席を空ける", sure: "灯りを消して帰りますか？", yes: "はい、帰ります", stay: "まだいます", key: "別のスマホでもこの机を使う", keyed: "コピーしました。別のスマホで開いてください。机の鍵なので、人には見せないでください。", left: "左の机", right: "右の机", share: "この机のリンクをコピー", report: "この言葉に問題がありますか？", reported: "ありがとうございます。確認します。",
      hint: "机をタップすると近づけます。つまむかスクロールで歩けます。",
      first: (f) => f === 1000 ? "屋上に来たのは、あなたが最初です。" : `${com(f)} 階に来たのは、あなたが最初です。`, dark: (f) => f === 1000 ? "屋上。真っ暗です。" : `${com(f)} 階。真っ暗です。`, lit: (f, n) => `${f === 1000 ? "屋上" : `${com(f)} 階`}。灯り ${com(n)} つ。`,
      snd: "音あり", mute: "音なし", said: "数字をひとつ言ってくれたので、灯りをつけておきました。", gone: "灯りを消しました。来てくれてありがとうございました。", mind: "誰かの机", isbot: "ここに座っているのはボットです。", wave: "手を振る", waved: (x) => `${san(x)}に手を振りました。戻ってきたら見えます。`, waves: (n) => `この机に ${com(n)} 人が手を振りました。`, forme: (x, n) => `${x.map(san).join("、")}${n ? `、ほか ${com(n)} 人` : ""}が手を振ってくれました。`, aria: "机がずらりと並んだ階です。矢印キーで歩き、Enter で机を開き、プラスとマイナスで近づいたり離れたりします。", ariab: "窓が千個ある暗いビル。窓ひとつが一階分です。矢印キーで階を選び、Enter で入ります。",
      sky: "ぜんぶの灯りを見る", lampb: "誰かのために灯りをつける", lampn: (n) => `いま ${com(n)} 灯。`, lamph: "誰かのために、灯りをつけておく。", lampp: "灯りは消えません。その人が来たら、座れます。",
      whom: "誰のため？", whyq: "どうして？", whys: ["今夜も仕事", "移動中", "遠くにいる", "長い一年だった", "ありがとう", "会いたい", "理由はない"], fromq: "お名前（任意）", numq: "机の番号（任意）", nump: "誕生日など", lampgo: "灯りをつける", lrules: "誰でも見られるので、呼び名で十分です。無料です。",
      lampon: "つきました。", sendit: (x) => `ずっとついています。${san(x)}に知らせるなら、このリンクをどうぞ。`, sendm: "ずっとついています。リンクがいるときは、こちらです。", send: "送る", ltweet: (x) => `${san(x)}のために、灯りをつけておきました。`, ltext: "灯りをつけておきました。",
      foryou: (x) => `${x ? san(x) : "誰か"}が、あなたのために灯りをつけておきました。`, lampfor: (x) => `${san(x)}のための灯りです。`, leftby: (x) => `${x ? san(x) : "誰か"}がつけておきました。`, sitf: "よければ、この机はあなたのものです。登録も、買うものもありません。", gotit: "見ました、ありがとう", gotsaid: (x) => `${x ? san(x) : "つけた人"}に、見たことが伝わります。`,
      yourswhy: ["今夜もお仕事なので、つけてあります。", "移動中ですね。着くころにもついています。", "遠くても、そこから見えます。", "長い一年でした。少し座ってください。", "ありがとう、だそうです。", "会いたい、とだけ書いてあります。", "理由はありません。ついているだけです。"],
      theirwhy: [(x) => `${san(x)}は今夜も仕事です。`, (x) => `${san(x)}は移動中です。`, (x) => `${san(x)}は遠くにいます。`, (x) => `${san(x)}には長い一年でした。`, () => "ありがとう、だそうです。", (x) => `${san(x)}に会いたいそうです。`, () => "理由はありません。ついているだけです。"],
      forx: (x) => `${san(x)}へ`, fromx: (x) => `${x} より`, gave: (x, y) => `${x ? san(x) : "誰か"}が、${san(y)}のためにつけた灯りです。`, gaveyou: (x) => `${x ? san(x) : "誰か"}が、あなたのためにつけた灯りです。`, lefth: "あなたがつけた灯り", still: "まだついています", saw: (d) => `${d}に見ました`, sawit: (x) => `${san(x)}が、あなたのつけた灯りを見ました。`, off: "灯りを消す", offsure: "この灯りを消しますか？", offyes: "はい、消します", offdone: "消しました。", another: "もうひとつつける", passon: "次はあなたの番です。誰のためにつけますか？",
      why: { by: "名前が長すぎます。24 文字までです。", because: "理由をひとつ選んでください。「理由はない」もあります。", number: "その番号の机はありません。", name: "名前には文字を入れてください。24 文字までです。", line: "長すぎます。60 文字までです。", thing: "机に置くものを選び直してください。", words: "それは机には書けません。リンク、アカウント名、コインの記号、電話番号は使えません。", taken: "たった今、誰かが座りました。となりはどうですか。", kept: "その席は取り置き中です。", slow: "今日はたくさん座りました。続きは明日どうぞ。", full: "今日の電球がなくなりました。また明日。", key: "このスマホには、その机の鍵がありません。", off: "スイッチが見つかりません。少ししてからもう一度どうぞ。" }
    }
  };
  { const w = [new URLSearchParams(location.search).get("l"), store.get("desks-l"), (navigator.language || "").slice(0, 2).toLowerCase()].find((x) => Object.hasOwn(W, x)); if (w) L = w; }
  const words = (x) => x === W.en.said ? t("said") : x, t = (k, ...a) => { const v = W[L][k]; return typeof v === "function" ? v(...a) : v; };

  // ---- sound. small, and only after somebody touches something
  let ac = null, loud = store.get("desks-s") !== false;
  const wake = () => { if (loud && !ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { loud = false; } if (ac && ac.state === "suspended") ac.resume(); };
  function tone(f, d, v, type = "sine", when = 0, to = f) { if (!ac || !loud) return; const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + when; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d); a.gain.setValueAtTime(v, s); a.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(a).connect(ac.destination); o.start(s); o.stop(s + d + .02); }
  const lamp = () => { tone(2100, .02, .09, "square"); tone(170, .06, .16, "triangle", .004, 90); }, bell = () => { tone(1480, 1.3, .13); tone(3520, .7, .045); }, lift = () => { tone(784, .5, .07); tone(659, .8, .07, "sine", .17); }, hi = () => { tone(880, .3, .08); tone(1175, .55, .07, "sine", .12); };

  // ---- what's known
  let kept = {}, keptN = 0, lights = { total: 0, floors: {}, latest: [] }, reach = null, me = store.get("desks-me"), lamps = (store.get("desks-lamps") || []).filter((q) => q && Number.isInteger(q.n)), guest = store.get("desks-for"), leaving = false, flash = null, view = "building", floor = 0, sel = null, hov = null, dirty = true, focusF = 0;
  const floors = new Map(), pops = new Map(); if (me && !(Number.isInteger(me.n) && typeof me.key === "string")) me = null;
  const D = window.OfficeStaffData, find = (list, name) => list.find((x) => x[0] === name) || list[0];
  function desk(n) {
    if (n === 0) return { state: "front", name: t("front").replace(/[.。]$/, ""), line: t("frontl"), thing: 22 };
    const f = floors.get(at(n).f), d = f && f.map.get(n); if (d) return { state: me && me.n === n ? "mine" : d.kind === "lamp" ? "lamp" : "taken", ...d, name: d.name || t("mind") };
    if (n < 1000) return kept[n] ? { state: "had", name: kept[n], line: t("had", n), thing: 10 } : { state: "kept" };
    return { state: "empty" };
  }
  const lit = (s) => s !== "empty" && s !== "kept", onFloor = (f) => (lights.floors[f] || 0) + (f === 0 ? keptN + 1 : 0);
  async function call(q, body) {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 15000);
    try { const r = await fetch(API + q, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }); reach = true; return await r.json(); } catch { reach = false; return null; } finally { clearTimeout(k); }
  }
  async function counts() { const d = await call(""); if (d && d.ok) { lights = d; tally(); redraw(); } else if (!lights.total) tally(); }
  const tally = () => { $("count").textContent = t("count", (lights.total || 0) + keptN + 1); $("lampn").textContent = lights.lamps ? t("lampn", lights.lamps) : ""; };
  async function load(f, fresh) {
    const had = floors.get(f); if (had && !fresh && Date.now() - had.when < 9000) return had;
    const d = await call(`?floor=${f}`); if (!d || !d.ok) return had || null;
    const map = new Map(d.desks.map(([n, name, line, thing, kind, since, here, by, because]) => [n, { name, line, thing, kind, at: since, in: here, by, because }]));
    if (me && at(me.n).f === f && had && had.map.has(me.n) && !map.has(me.n) && Date.now() - (me.when || 0) < 60000) map.set(me.n, had.map.get(me.n));
    if (had) for (const n of map.keys()) if (!had.map.has(n)) { pops.set(n, performance.now()); if (f === floor && view === "floor") lamp(); }
    floors.set(f, { map, when: Date.now() }); redraw(); if (sel !== null && at(sel).f === f && !$("panel").contains(document.activeElement)) paint(); return floors.get(f);
  }

  // ---- drawing: small pictures first
  let CSSW = 0, CSSH = 0, dpr = 1; const box = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const bits = new Map(), things = window.DeskThings.map(([, pal, px]) => { const c = box(16, 16), k = c.getContext("2d"); for (let i = 0; i < 256; i++) if (px[i] !== ".") { k.fillStyle = pal[parseInt(px[i], 36)]; k.fillRect(i % 16, i >> 4, 1, 1); } return c; });
  function run(parts) { // the front desk's own Noun, put together from the same box of parts
    const out = new Uint8ClampedArray(4096); for (const [, h] of parts) { const b = (i) => parseInt(h.slice(i * 2, i * 2 + 2), 16), right = b(2), left = b(4); let px = left, y = b(1); for (let i = 5; i + 1 < h.length / 2; i += 2) { const c = b(i + 1) ? D.palette[b(i + 1)] : null; for (let k = 0; k < b(i); k++) { if (c && px < 32 && y < 32) { const o = (y * 32 + px) * 4; out.set([0, 2, 4].map((q) => parseInt(c.slice(q, q + 2), 16)), o); out[o + 3] = 255; } if (++px >= right) { px = left; y++; } } } } return out;
  }
  function noun(n) {
    let c = bits.get(n); if (c) return c; c = box(32, 32); const m = D.images;
    c.getContext("2d").putImageData(new ImageData(n === 0 ? run([find(m.bodies, "red"), find(m.heads, "calculator"), find(m.glasses, "square black")]) : window.OfficeStaff.pixels(n), 32, 32), 0, 0);
    if (bits.size > 900) bits.delete(bits.keys().next().value); bits.set(n, c); return c;
  }
  const glow = (() => { const c = box(128, 128), k = c.getContext("2d"), r = k.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, "rgba(255,196,64,.85)"); r.addColorStop(.35, "rgba(255,184,31,.28)"); r.addColorStop(1, "rgba(255,184,31,0)"); k.fillStyle = r; k.fillRect(0, 0, 128, 128); return c; })();
  function outline(k, color, w) { // a dark desk: chair pushed in, lamp off
    k.strokeStyle = color; k.fillStyle = DEEP; k.lineWidth = w; k.lineJoin = "round"; const p = new Path2D("M133 96V63M150 96V63M167 96V63M130 133V160M170 133V160M197 96V35H179"); k.stroke(p);
    k.beginPath(); k.roundRect(126, 53, 48, 12, 5); k.fill(); k.stroke(); k.strokeRect(122, 127, 56, 6); k.fillRect(85, 96, 130, 9); k.strokeRect(85, 96, 130, 9); k.strokeRect(94, 105, 9, 55); k.strokeRect(197, 105, 9, 55);
    const s = new Path2D("M166 48L172 31H184L190 48Z"); k.fill(s); k.stroke(s);
  }
  const sheets = new Map();
  function sheet(color, cell) { // that desk at one size, kept so a thousand of them cost nothing
    const q = Math.max(8, Math.round(cell / 6) * 6), id = color + q; let c = sheets.get(id); if (c) return c; c = box(q, q * CH / CW); const k = c.getContext("2d"), z = q / CW; k.scale(z, z); outline(k, color, Math.max(4, 1.5 / z * .8)); if (sheets.size > 40) sheets.clear(); sheets.set(id, c); return c;
  }
  let tile = null; const dashes = () => { if (tile) return tile; const c = box(60, 42), k = c.getContext("2d"); k.scale(.2, .2); k.fillStyle = BLUE; k.fillRect(85, 96, 130, 15); k.fillRect(94, 105, 12, 55); k.fillRect(194, 105, 12, 55); return (tile = g.createPattern(c, "repeat")); };
  function chair() { // nobody's in it yet. it stands where they'll be, 128 wide
    const R = (c, x, y, w, h, r) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }; g.save(); g.translate(20, FL - 128);
    g.strokeStyle = g.fillStyle = BLUE; g.lineWidth = 8; g.lineCap = "round"; g.stroke(new Path2D("M69 92V110M69 108L38 118M69 108L100 118M42 70Q44 86 58 87")); for (const x of [38, 69, 100]) { g.beginPath(); g.arc(x, 122, 6, 0, 7); g.fill(); }
    g.save(); g.translate(41, 49); g.rotate(-.087); g.translate(-41, -49); R("#4c63b8", 33, 20, 16, 58, 8); R("#9db9ff", 45, 25, 4, 48, 2); g.restore(); R("#4c63b8", 38, 80, 66, 14, 7); R("#9db9ff", 44, 80, 56, 4, 2); g.restore();
    g.fillStyle = CREAM; g.beginPath(); g.moveTo(217, 96); g.lineTo(220, 74); g.lineTo(244, 74); g.lineTo(247, 96); g.fill(); g.fillStyle = NAVY; g.fillRect(225, 79, 14, 3); g.fillRect(225, 85, 10, 3); g.fillStyle = CORAL; g.fillRect(224, 90, 5, 3);
  }
  function litDesk(n, d, X, Y, z, now) {
    const pop = pops.get(n), age = pop ? (now - pop) / 420 : 1; if (pop && age >= 1) pops.delete(n); const on = pop ? clamp(age, 0, 1) : 1, flick = pop && age < .5 && Math.floor(age * 14) % 2 ? .25 : 1;
    g.save(); g.translate(X, Y); g.scale(z, z); const base = g.globalAlpha; g.globalAlpha = base * on * flick;
    g.globalCompositeOperation = "lighter"; g.drawImage(glow, -30, -36, 360, 250); g.globalCompositeOperation = "source-over";
    g.fillStyle = "rgba(255,184,31,.24)"; g.beginPath(); g.ellipse(150, FL + 2, 142, 15, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,196,64,.3)"; g.beginPath(); g.moveTo(236, 51); g.lineTo(251, 51); g.lineTo(269, 96); g.lineTo(158, 96); g.fill(); g.globalAlpha = base;
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    R("#6b4427", 159, 105, 9, 55); R("#6b4427", 262, 105, 9, 55); R("#75492a", 230, 105, 38, 26); R(SUN, 243, 116, 12, 4); R(BROWN, 150, 96, 130, 9); R("#a97448", 150, 96, 130, 2);
    R(CORAL, 252, 92, 20, 4); R(CORAL, 260, 35, 4, 59); R(CORAL, 242, 35, 22, 4); g.beginPath(); g.moveTo(231, 48); g.lineTo(237, 31); g.lineTo(249, 31); g.lineTo(255, 48); g.fill(); R(CREAM, 235, 48, 16, 4);
    g.imageSmoothingEnabled = false; if (things[d.thing]) g.drawImage(things[d.thing], 168, 48, 48, 48); const bob = d.in && !calm.matches && Math.sin(now / 420 + n) > .55 ? -4 : 0; if (d.kind !== "lamp") g.drawImage(noun(n), 20, FL - 128 + bob, 128, 128); g.imageSmoothingEnabled = true; if (d.kind === "lamp") chair(); g.restore();
  }
  const FACE = () => L === "ja" ? 'Jost, "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif' : 'Jost, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  const fit = (s, w, size, weight = 700) => { g.font = `${weight} ${size}px ${FACE()}`; if (g.measureText(s).width <= w) return s; let a = [...s]; while (a.length > 1 && g.measureText(a.join("") + "…").width > w) a.pop(); return a.join("") + "…"; };

  // ---- the floor
  const cam = { x: 0, y: 0, z: 1 }, torch = { x: -999, y: -999, on: 0 }; let rowsN = 1000;
  const size = () => floor === 1000 ? { w: CW, h: CH } : { w: 1000 * CW, h: 1000 * CH }, whole = () => { const s = size(); return floor === 1000 ? Math.min(CSSW / (CW * 2.2), CSSH / (CH * 2.6)) : Math.min(CSSW * .9 / s.w, (CSSH - 190) / s.h); }, near = () => clamp(Math.min(CSSW / 330, CSSH / 250), .9, 2.4);
  const spot = (n) => { const p = at(n); return { x: (p.s + .5) * CW, y: (p.r + .5) * CH }; };
  function drawFloor(a, now) {
    const z = cam.z, cw = CW * z, ch = CH * z, x0 = CSSW / 2 - cam.x * z, y0 = CSSH / 2 - cam.y * z; rowsN = floor === 1000 ? 1 : 1000;
    const c0 = Math.max(0, Math.floor(-x0 / cw)), c1 = Math.min(rowsN - 1, Math.floor((CSSW - x0) / cw)), r0 = Math.max(0, Math.floor(-y0 / ch)), r1 = Math.min(rowsN - 1, Math.floor((CSSH - y0) / ch)); let busy = false;
    g.globalAlpha = a; const fx = Math.max(0, x0), fw = Math.min(CSSW, x0 + rowsN * cw) - fx, fy = Math.max(0, y0), fh = Math.min(CSSH, y0 + rowsN * ch) - fy; if (fw <= 0 || fh <= 0) return false;
    g.fillStyle = "#0d1838"; g.fillRect(fx, fy, fw, fh);
    if (ch > 9) { g.fillStyle = NAVY; g.globalAlpha = a * clamp((ch - 9) / 14, 0, 1); for (let r = r0; r <= r1; r++) g.fillRect(fx, y0 + r * ch + FL * z, fw, (CH - FL) * z); g.globalAlpha = a; }
    const map = (floors.get(floor) || { map: new Map() }).map, is = (n) => map.has(n) || n === 0 || (n < 1000 && kept[n]);
    if (torch.on && cw < 300) { const r = g.createRadialGradient(torch.x, torch.y, 0, torch.x, torch.y, 250); r.addColorStop(0, "rgba(143,180,255,.13)"); r.addColorStop(1, "rgba(143,180,255,0)"); g.fillStyle = r; g.fillRect(fx, fy, fw, fh); }
    if (cw >= 24) {
      const dim = sheet(BLUE, cw * dpr), hot = sheet(SKY, cw * dpr), show = cw >= 128, small = clamp(22 * z, 11, 19);
      for (let r = r0; r <= r1; r++) for (let s = c0; s <= c1; s++) {
        const n = num(floor, r, s); if (is(n)) continue; const X = x0 + s * cw, Y = y0 + r * ch, d = torch.on ? Math.hypot(X + cw / 2 - torch.x, Y + ch / 2 - torch.y) : 1e4, k = clamp(1 - d / 250, 0, 1), me_ = n === sel;
        g.globalAlpha = a * (cw < 60 ? .55 : .7); g.drawImage(dim, X, Y, cw, ch); if (k > .02 || me_) { g.globalAlpha = a * (me_ ? 1 : k); g.drawImage(me_ ? sheet(SUN, cw * dpr) : hot, X, Y, cw, ch); }
        if (show) { g.globalAlpha = a * (me_ ? 1 : Math.max(.34, k)); g.fillStyle = me_ ? SUN : SKY; g.textAlign = "center"; g.font = `700 ${small}px Jost, sans-serif`; g.fillText(com(n), X + cw / 2, Y + (FL + 27) * z); }
      }
    } else if (cw >= 3.2) { const p = dashes(), m = new DOMMatrix().translateSelf(x0, y0).scaleSelf(cw / 60, ch / 42); p.setTransform(m); g.globalAlpha = a * clamp((cw - 3.2) / 7, 0, .7); g.fillStyle = p; g.fillRect(fx, fy, fw, fh); }
    if (cw < 40) { g.globalAlpha = a * clamp((40 - cw) / 24, 0, .5); g.strokeStyle = BLUE; g.lineWidth = 1; g.beginPath(); for (let i = 0; i <= rowsN; i += 100) { const X = Math.round(x0 + i * cw) + .5, Y = Math.round(y0 + i * ch) + .5; if (X >= fx && X <= fx + fw + 1) { g.moveTo(X, fy); g.lineTo(X, fy + fh); } if (Y >= fy && Y <= fy + fh + 1) { g.moveTo(fx, Y); g.lineTo(fx + fw, Y); } } g.stroke(); }
    const lone = clamp(1 - Math.log10(1 + map.size + (floor ? 0 : keptN)) / 3, 0, 1); // one lamp on a dark floor has to be findable from the door
    const each = (n, d) => {
      const p = at(n), X = x0 + p.s * cw, Y = y0 + p.r * ch; if (X < -cw * 1.2 || Y < -ch * 1.2 || X > CSSW + cw * .2 || Y > CSSH + ch * .2) return; g.globalAlpha = a; if (pops.has(n)) busy = true;
      if (cw >= 24) {
        if (n === sel) { g.strokeStyle = SUN; g.lineWidth = 3; g.beginPath(); g.roundRect(X + 3, Y + 6 * z, cw - 6, ch - 8 * z, 12); g.stroke(); }
        litDesk(n, d, X, Y, z, now); if (d.in) busy = busy || "slow";
        if (cw >= 88) { const f1 = clamp(25 * z, 11.5, 23); g.textAlign = "center"; g.fillStyle = n === sel ? SUN : CREAM; const w8 = d.state === "lamp", l2 = w8 ? d.by && t("fromx", d.by) : words(d.line); g.fillText(fit(w8 ? t("forx", d.name) : d.name, cw * .92, f1), X + cw / 2, Y + (FL + 26) * z); if (cw >= 230 && l2) { const f2 = clamp(17 * z, 11, 17); g.fillStyle = "#b9c8f2"; g.fillText(fit(l2, cw * .95, f2, 500), X + cw / 2, Y + (FL + 45) * z); } }
      } else { const w = Math.max(2.2 + 2.6 * lone, cw * .72), h = Math.max(2.2 + 2.6 * lone, ch * .6), q = Math.max(13 + 66 * lone, cw * 3.4), X2 = X + cw / 2, Y2 = Y + ch / 2; g.globalCompositeOperation = "lighter"; g.globalAlpha = a * mix(.3 + .5 * lone, .85, clamp((cw - 1) / 9, 0, 1)); g.drawImage(glow, X2 - q / 2, Y2 - q / 2, q, q); g.globalCompositeOperation = "source-over"; g.globalAlpha = a; g.fillStyle = d.state === "mine" ? CORAL : "#ffd77a"; g.fillRect(X2 - w / 2, Y2 - h / 2, w, h); }
    };
    if (floor === 0) { each(0, desk(0)); for (const n in kept) each(+n, desk(+n)); } for (const n of map.keys()) each(n, desk(n));
    const shade = g.createLinearGradient(0, 0, 0, 84); shade.addColorStop(0, "rgba(11,21,51,.92)"); shade.addColorStop(1, "rgba(11,21,51,0)"); g.globalAlpha = a; g.fillStyle = shade; g.fillRect(0, 0, CSSW, 84);
    g.globalAlpha = 1; return busy;
  }

  // ---- the building. one window for every floor
  const bl = {}; const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261224), stars = Array.from({ length: 170 }, () => [rnd(), rnd() * .8, rnd() * 1.3 + .4, rnd()]);
  const low = () => CSSW <= 900 && CSSW >= 600 && CSSH <= 520, side = () => CSSW > 900 || low();      // low is a phone held sideways. it gets the wide page, smaller
  function layout() {
    const wide = side(), bw = low() ? CSSW * .42 : wide ? clamp(CSSW * .4, 380, 760) : CSSW - 44, top = wide ? Math.max(76, CSSH * .11) : Math.max(324, CSSH * .47), bh = CSSH - top - (low() ? 78 : wide ? 104 : 132), gw = Math.sqrt(bw * bh / 1000 / 1.12); bl.cols = clamp(Math.floor(bw / gw), 12, 50); bl.rows = Math.ceil(1000 / bl.cols); bl.gw = bw / bl.cols; bl.gh = (bh - 14) / bl.rows; bl.w = bw; bl.x = wide ? CSSW - bw - Math.max(40, CSSW * .055) : 22; bl.y = top; bl.h = bh;
  }
  const win = (f) => ({ x: bl.x + (f % bl.cols) * bl.gw, y: bl.y + 14 + (bl.rows - 1 - Math.floor(f / bl.cols)) * bl.gh });
  function hit(px, py) { if (Math.hypot(px - (bl.x + bl.w * .72), py - (bl.y - 34)) < 30) return 1000; const c = Math.floor((px - bl.x) / bl.gw), r = Math.floor((py - bl.y - 14) / bl.gh); if (c < 0 || c >= bl.cols || r < 0 || r >= bl.rows) return null; const f = (bl.rows - 1 - r) * bl.cols + c; return f < 1000 ? f : null; }
  function drawBuilding(a, k) {
    g.save(); g.globalAlpha = a; if (k > 0) { const p = floor === 1000 ? { x: bl.x + bl.w * .72, y: bl.y - 34 } : win(floor), px = p.x + bl.gw / 2, py = p.y + bl.gh / 2, s = Math.pow(26, k); g.translate(mix(px, CSSW / 2, k), mix(py, CSSH / 2, k)); g.scale(s, s); g.translate(-px, -py); }
    for (const [x, y, r, c] of stars) { g.fillStyle = c > .8 ? SUN : c > .5 ? CREAM : SKY; g.globalAlpha = a * (.35 + c * .5); g.beginPath(); g.arc(x * CSSW, y * CSSH, r, 0, 7); g.fill(); } g.globalAlpha = a;
    const mx = low() ? bl.x - 36 : side() ? bl.x - 74 : CSSW * .9, my = low() ? 84 : side() ? 112 : bl.y - 66, mr = CSSW > 900 ? 36 : 19; g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = "#ecd9a8"; for (const [q, w, e] of [[-.3, -.25, .2], [.25, .1, .27], [-.15, .4, .14], [.32, -.42, .11]]) { g.beginPath(); g.arc(mx + q * mr, my + w * mr, e * mr, 0, 7); g.fill(); }
    g.fillStyle = "#0e1a40"; for (const [x, w, h] of [[-.02, .1, .2], [.07, .07, .31], [.15, .13, .16], [.29, .08, .25], [.38, .1, .14], [.9, .14, .24]]) g.fillRect(x * CSSW, bl.y + bl.h - CSSH * h, w * CSSW, CSSH * h);
    g.fillStyle = "#0a1230"; g.fillRect(-CSSW, bl.y + bl.h, CSSW * 3, CSSH); g.fillStyle = "#1a2a63"; g.fillRect(-CSSW, bl.y + bl.h, CSSW * 3, 3);
    g.fillStyle = "#1a2a63"; g.fillRect(bl.x - 6, bl.y - 6, bl.w + 12, 14); g.fillStyle = "#111d49"; g.fillRect(bl.x, bl.y, bl.w, bl.h);
    const rx = bl.x + bl.w * .72, top = onFloor(1000); g.strokeStyle = "#2c418a"; g.lineWidth = 3; g.beginPath(); g.moveTo(rx - 15, bl.y - 6); g.lineTo(rx - 15, bl.y - 21); g.moveTo(rx + 15, bl.y - 6); g.lineTo(rx + 15, bl.y - 21); g.moveTo(rx - 21, bl.y - 21); g.lineTo(rx + 21, bl.y - 21); g.moveTo(rx + 12, bl.y - 21); g.lineTo(rx + 12, bl.y - 41); g.lineTo(rx + 2, bl.y - 41); g.stroke(); if (top) { g.globalCompositeOperation = "lighter"; g.drawImage(glow, rx - 44, bl.y - 78, 88, 88); g.globalCompositeOperation = "source-over"; }
    const pw = bl.gw * .66, ph = bl.gh * .64; g.fillStyle = "#1c2c68"; for (let f = 0; f < 1000; f++) { const p = win(f); g.fillRect(p.x + (bl.gw - pw) / 2, p.y + (bl.gh - ph) / 2, pw, ph); }
    const all = new Set([0, ...Object.keys(lights.floors).map(Number)]); for (const f of all) { const n = onFloor(f); if (!n || f > 999) continue; const p = win(f), k2 = clamp(.5 + .13 * Math.log2(1 + n), 0, 1), fl = flash && flash.f === f ? clamp(1 - (performance.now() - flash.t) / 900, 0, 1) : 0, q = bl.gw * (2.4 + k2 * 1.7) * (1 + 4 * fl); if (fl) dirty = true; g.globalCompositeOperation = "lighter"; g.globalAlpha = a * k2; g.drawImage(glow, p.x + bl.gw / 2 - q / 2, p.y + bl.gh / 2 - q / 2, q, q); g.globalCompositeOperation = "source-over"; g.globalAlpha = a; g.fillStyle = k2 > .8 ? "#ffd77a" : SUN; g.fillRect(p.x + (bl.gw - pw) / 2, p.y + (bl.gh - ph) / 2, pw, ph); }
    if (me) { const f = at(me.n).f; if (f < 1000) { const p = win(f); g.strokeStyle = CORAL; g.lineWidth = 2; g.strokeRect(p.x + 1, p.y + 1, bl.gw - 2, bl.gh - 2); } }
    if (hov !== null && view === "building") {
      const p = hov === 1000 ? { x: rx - bl.gw / 2, y: bl.y - 40 } : win(hov), n = onFloor(hov), s = n ? t("lit", hov, n) : t("dark", hov); if (hov !== 1000) { g.strokeStyle = CREAM; g.lineWidth = 2.5; g.strokeRect(p.x, p.y, bl.gw, bl.gh); }
      g.font = `700 18px ${FACE()}`; const w = g.measureText(s).width + 26, X = clamp(p.x + bl.gw / 2 - w / 2, 10, CSSW - w - 10), Y = p.y > 60 ? p.y - 46 : p.y + bl.gh + 8; g.fillStyle = CREAM; g.beginPath(); g.roundRect(X, Y, w, 36, 10); g.fill(); g.fillStyle = NAVY; g.textAlign = "left"; g.fillText(s, X + 13, Y + 24);
    } g.restore(); g.globalAlpha = 1;
  }

  // ---- moving about
  let through = 0, go_ = null, fly = null, glide = null, timer = 0; // through: 0 outside, 1 inside
  function frame(now) {
    let more = false;
    if (go_) { const k = calm.matches ? 1 : clamp((now - go_.t) / 760, 0, 1); through = go_.to ? ease(k) : 1 - ease(k); if (k >= 1) { const f = go_.then; go_ = null; if (f) f(); } more = true; }
    if (fly) { const k = calm.matches ? 1 : clamp((now - fly.t) / fly.ms, 0, 1), e = ease(k); cam.x = mix(fly.a.x, fly.b.x, e); cam.y = mix(fly.a.y, fly.b.y, e); cam.z = Math.exp(mix(Math.log(fly.a.z), Math.log(fly.b.z), e) - fly.dip * Math.sin(Math.PI * e)); if (k >= 1) { const f = fly.then; fly = null; if (f) f(); } more = true; }
    if (glide) { cam.x -= glide.x / cam.z; cam.y -= glide.y / cam.z; glide.x *= .93; glide.y *= .93; hold(); if (Math.hypot(glide.x, glide.y) < .25) glide = null; more = true; }
    if (dirty || more) {
      dirty = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; const s = g.createLinearGradient(0, 0, 0, CSSH); s.addColorStop(0, DEEP); s.addColorStop(1, "#101d49"); g.fillStyle = s; g.fillRect(0, 0, CSSW, CSSH);
      if (through < 1) drawBuilding(1 - through * through, through); const busy = through > 0 ? drawFloor(clamp((through - .35) / .65, 0, 1), now) : false; if (busy === true) dirty = true; else if (busy === "slow" && !calm.matches) { clearTimeout(timer); timer = setTimeout(() => { dirty = true; kick(); }, 260); }
    }
    raf = more || dirty ? requestAnimationFrame(frame) : 0;
  }
  let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(frame); }, redraw = () => { dirty = true; kick(); };
  function hold() { const s = size(), mx = CSSW / 2 / cam.z, my = CSSH / 2 / cam.z; cam.x = s.w * cam.z < CSSW ? s.w / 2 : clamp(cam.x, mx - 150 / cam.z, s.w - mx + 150 / cam.z); cam.y = s.h * cam.z < CSSH ? s.h / 2 : clamp(cam.y, my - 190 / cam.z, s.h - my + 230 / cam.z); }
  function zoom(px, py, k) { const a = cam.z, b = clamp(a * k, whole() * .5, near() * 1.35); if (b < whole() * .74 && k < 1) return outside(); cam.x += (px - CSSW / 2) * (1 / a - 1 / b); cam.y += (py - CSSH / 2) * (1 / a - 1 / b); cam.z = b; hold(); redraw(); }
  function travel(b, then) { const d = Math.hypot(b.x - cam.x, b.y - cam.y) * Math.min(cam.z, b.z) / Math.max(CSSW, 500), dip = clamp(Math.log(1 + d) * .62, 0, Math.log(Math.min(cam.z, b.z) / whole()) + .1); glide = null; fly = { a: { ...cam }, b, t: performance.now(), ms: clamp(520 + Math.log(1 + d) * 420 + Math.abs(Math.log(b.z / cam.z)) * 130, 420, 2300), dip: Math.max(0, dip), then }; kick(); }
  const aim = (n) => { const p = spot(n), z = clamp(cam.z, near() * .82, near() * 1.1), wide = side(), ax = wide ? (CSSW - (low() ? 356 : 420)) / 2 : CSSW / 2, ay = wide ? CSSH * .46 : CSSH * .17; return { x: p.x - (ax - CSSW / 2) / z, y: p.y - (ay - CSSH / 2) / z, z }; };
  async function inside(f, then) {
    if (view === "floor" && f === floor) return then && then(); wake(); lift(); shut(); const got = load(f), start = () => { floor = f; view = "floor"; document.body.dataset.view = "floor"; hov = null; const s = size(); cam.x = s.w / 2; cam.y = s.h / 2; cam.z = whole(); label(); go_ = { t: performance.now(), to: 1, then: async () => { await got; if (!onFloor(f) && !(floors.get(f) || { map: new Map() }).map.size && reach) say(t("first", f)); else if (!then && !store.get("desks-h")) { say(t("hint")); store.set("desks-h", 1); } if (then) then(); redraw(); } }; redraw(); };
    if (view === "floor") outside(start); else start();
  }
  function outside(then) { if (view === "building") return then && then(); fly = glide = null; shut(); view = "building"; label(); if (location.hash && !then) history.replaceState(null, "", location.pathname); go_ = { t: performance.now(), to: 0, then: () => { if (!then) document.body.dataset.view = "building"; if (then) then(); redraw(); } }; if (!then) document.body.dataset.view = "building"; counts(); kick(); }
  const visit = (n, quiet) => inside(at(n).f, () => { sel = n; travel(aim(n), () => { if (!quiet) open(n); }); });

  // ---- the panel
  let pickThing = 0, editing = false; const P = $("panel"), say = (s) => { const e = $("toast"); e.textContent = s; clearTimeout(say.k); say.k = setTimeout(() => { e.textContent = ""; }, 5200); };
  function shut() { if (P.hidden) return; P.hidden = true; document.body.classList.remove("open", "leaving"); editing = leaving = false; sel = null; redraw(); }
  function open(n, keys) { sel = n; editing = leaving = false; document.body.classList.remove("leaving"); P.hidden = false; P.scrollTop = 0; document.body.classList.add("open"); paint(); history.replaceState(null, "", `#${n}`); redraw(); if (keys) { const e = P.querySelector("input:not([hidden]),button:not(.x)"); if (e) e.focus(); } if (n > 999) call(`?n=${n}`).then((d) => { if (!d || !d.ok || !d.desk) return; if (d.lamp) gifts.set(n, d.lamp); hear(n, d.waves); if (sel !== n) return; const f = floors.get(at(n).f), q = d.desk, had = f && f.map.get(n); if (f && (!had || had.kind !== q.kind)) f.map.set(n, { name: q.name, line: q.line, thing: q.thing, kind: q.kind, at: q.at, in: q.in, by: d.lamp && d.lamp.by, because: d.lamp && d.lamp.because }); else if (!d.lamp) return; if (!editing) paint(); redraw(); }); }
  const beside = (n) => n === MAX || n < 1000 ? [] : [n + 1, n - 1].filter((m) => m > 999 && m < MAX && Math.floor(m / 1000) === Math.floor(n / 1000));
  function act(k, fn, extra) { const b = document.createElement(extra ? "a" : "button"); if (extra) b.href = extra; else { b.type = "button"; b.addEventListener("click", fn); } b.textContent = t(k); $("acts").append(b); return b; }
  async function copy(s, b, done) { try { await navigator.clipboard.writeText(s); } catch { window.prompt(t("copy"), s); } if (b) { const was = b.textContent; b.textContent = t("copied"); setTimeout(() => { b.textContent = was; }, 1800); } if (done) say(done); }
  const gifts = new Map(), wavesAt = new Map(); // who has waved at a desk. it's names and a count, there are no words in a wave
  function hear(n, w) {
    if (!w || !w.latest) return; wavesAt.set(n, w); if (sel === n && !editing) waveline();
    if (!me || me.n !== n) return; const seen = store.get("desks-w") || 0, fresh = w.latest.filter((q) => q[2] > seen); if (!fresh.length) return;
    store.set("desks-w", Math.max(...fresh.map((q) => q[2]))); say(t("forme", ...who(fresh, fresh.length === w.latest.length ? w.n : fresh.length))); hi();
  }
  const who = (list, n) => [list.slice(0, 3).map((q) => q[1]), Math.max(0, n - Math.min(3, list.length))];
  function waveline() { const d = desk(sel), w = wavesAt.get(sel); $("waved").textContent = !w || !w.n ? "" : d.state === "mine" ? t("forme", ...who(w.latest, w.n)) : d.state === "taken" ? t("waves", w.n) : ""; }
  async function wave(n, b) { wake(); b.disabled = true; const d = await call("", { do: "wave", n: me.n, key: me.key, to: n }); if (!d || !d.ok) { b.disabled = false; say(bad(d)); if (d && d.why === "key") { keep(null); paint(); } return; } hi(); say(t("waved", desk(n).name)); const w = await call(`?n=${n}`); if (w && w.ok) hear(n, w.waves); }
  function face(n, ghost) { const k = $("pic").getContext("2d"); k.globalCompositeOperation = "source-over"; k.clearRect(0, 0, 32, 32); k.drawImage(noun(n), 0, 0); if (ghost) { k.globalCompositeOperation = "source-in"; k.fillStyle = "#d9c79c"; k.fillRect(0, 0, 32, 32); } }
  function paint() {
    const n = sel; if (n === null) return leaving ? lampform() : undefined; $("lampf").hidden = $("left").hidden = true; $("who").hidden = false; const p = at(n), d = desk(n), mine = d.state === "mine", own = lamps.find((q) => q.n === n), g2 = gifts.get(n), because = d.because === undefined ? g2 && g2.because : d.because; $("pn").textContent = com(n); $("where").textContent = (p.f === 1000 ? t("roof") : t("where", p)) + (d.kind === "bot" ? (L === "en" ? ". " : "。") + t("isbot") : ""); face(n, d.state === "lamp"); $("pic").hidden = d.state === "kept"; $("gift").textContent = g2 && (mine || d.state === "taken") ? mine ? t("gaveyou", g2.by) : t("gave", g2.by, d.name) : "";
    $("says").textContent = d.state === "empty" ? t("empty") : d.state === "kept" ? t("kept") : d.state === "front" ? t("front") : mine ? t("yours") : t("of", d.name); $("line").textContent = d.state === "empty" ? t("emptyl") : d.state === "kept" ? t("keptl", n) : [mine ? d.name : "", words(d.line), d.at && !d.line ? t("since", day(d.at)) : ""].filter(Boolean).join(L === "zh" || L === "ja" ? "。" : ". ").replace(/\.\. /g, ". ");
    if (d.state === "lamp") return lampdesk(n, d, own, because || 0);
    const ask = (d.state === "empty" && !me) || editing; $("sit").hidden = !ask; if (ask) { $("sitb").textContent = t(editing ? "save" : "sit"); $("sitb").disabled = false; $("err").textContent = ""; if (editing) { $("name").value = d.name; $("note").value = d.line || ""; pickThing = d.thing; } toys(); }
    $("acts").replaceChildren(); $("after").hidden = !(mine && !editing); waveline();
    if (me && d.state === "taken" && n > 999) { const b = act("wave", () => wave(n, b)); b.className = "big"; }
    if (mine && !editing) { const m = beside(n).find((q) => desk(q).state === "empty"), turn = g2 && !lamps.length; $("inv").textContent = turn ? t("passon") : m ? t("inv") : t(n === MAX ? "alone" : "full"); $("link").hidden = turn || !m; $("post").hidden = Boolean(turn); $("copy").parentElement.hidden = !turn && !m; if (turn) { $("copy").textContent = t("lampb"); $("copy").onclick = lampform; } else if (m) { $("link").textContent = LINK + m; $("copy").textContent = t("copy"); $("copy").onclick = () => copy(LINK + m, $("copy")); $("post").href = `https://x.com/intent/post?text=${encodeURIComponent(t("tweet", n))}&url=${encodeURIComponent(LINK + m)}`; } act("edit", () => { editing = true; paint(); $("name").focus(); }); act("key", () => copy(`https://officenoun.xyz/desks/#me=${me.n}.${me.key}`, null, t("keyed"))); act("leave", leave); if (!turn) act("lampb", lampform); }
    if (d.state === "empty" && me) { const b = act("move", () => move(n)); b.className = "big"; }
    if (d.state === "front") { const b = act("ring", () => { wake(); bell(); }); b.className = "big"; }
    if (d.state === "kept") act("find", findOne); if (!mine && !editing && n > 999 && n < MAX) for (const [q, w] of [[n - 1, "left"], [n + 1, "right"]]) if (beside(n).includes(q)) act(w, () => visit(q));
    if (!editing && d.state !== "front" && !mine) act("share", (e) => copy(LINK + n, e.target)); if (d.state === "taken") act("report", async (e) => { e.target.disabled = true; await call("", { do: "report", n }); e.target.textContent = t("reported"); });
  }

  // ---- a lamp for somebody. they aren't here yet, so there's a chair, and a card with their name on it
  let why_ = -1; const chips = (w, list, pick) => { w.replaceChildren(...list.map((s, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = s; b.setAttribute("aria-pressed", String(i === pick)); b.addEventListener("click", () => { why_ = i; [...w.children].forEach((q, j) => q.setAttribute("aria-pressed", String(j === i))); $("lerr").textContent = ""; }); return b; })); };
  function lampform() {
    const fresh = !leaving; leaving = true; editing = false; sel = null; P.hidden = false; document.body.classList.add("open", "leaving"); $("pn").textContent = t("lamph"); $("where").textContent = t("lampp"); $("who").hidden = $("sit").hidden = $("after").hidden = true; $("acts").replaceChildren(); $("gift").textContent = $("waved").textContent = "";
    $("lampf").hidden = false; $("lampgo").textContent = t("lampgo"); $("lampgo").disabled = false; $("numb").placeholder = t("nump"); chips($("whys"), t("whys"), why_); if (fresh) { $("whom").value = $("numb").value = $("lerr").textContent = ""; P.scrollTop = 0; if (!matchMedia("(pointer: coarse)").matches) $("whom").focus({ preventScroll: true }); }
    const L2 = $("left"); L2.hidden = !lamps.length; L2.replaceChildren(); if (lamps.length) { const h = document.createElement("h3"); h.textContent = t("lefth"); L2.append(h, ...lamps.map((q) => { const b = document.createElement("button"), i = document.createElement("i"); b.type = "button"; b.textContent = q.name; i.textContent = q.got ? t("saw", day(q.got)) : t("still"); b.append(i); b.addEventListener("click", () => { wake(); visit(q.n); }); return b; })); } redraw();
  }
  const linkto = (n, pass) => { const q = new URLSearchParams([...(pass ? [["for", pass]] : []), ...(L === "en" ? [] : [["l", L]])]).toString(); return LINK + n + (q && `?${q}`); };
  function lampdesk(n, d, own, because) { // three ways to look at one: you left it, it's for you, or you're passing
    const pass = guest && guest.n === n && !own ? guest.pass : "", y = $("says"), line = $("line"); $("sit").hidden = true; $("acts").replaceChildren(); $("after").hidden = !own; waveline();
    y.textContent = own ? t("lampon") : pass ? t("foryou", d.by) : t("lampfor", d.name); line.textContent = pass ? t("yourswhy")[because] : `${own ? "" : t("leftby", d.by) + (L === "zh" || L === "ja" ? "" : " ")}${t("theirwhy")[because](d.name)}`;
    if (own) {
      const url = linkto(n, own.pass), share = typeof navigator.share === "function"; $("inv").textContent = because === 5 ? t("sendm") : t("sendit", d.name); $("link").hidden = $("post").hidden = $("copy").parentElement.hidden = false; $("link").textContent = url; $("copy").textContent = t(share ? "send" : "copy"); $("copy").onclick = () => share ? navigator.share({ text: t("ltext"), url }).catch(() => {}) : copy(url, $("copy"));
      $("post").href = `https://x.com/intent/post?text=${encodeURIComponent(t("ltweet", d.name))}&url=${encodeURIComponent(linkto(n))}`; if (share) act("copy", (e) => copy(url, e.target)); act("another", lampform); act("off", () => { const a = $("acts"); a.replaceChildren(); const p = document.createElement("p"); p.className = "says"; p.style.width = "100%"; p.textContent = t("offsure"); a.append(p); act("offyes", () => unlamp(own)); act("stay", paint); }); return;
    }
    if (pass) { const b = act(me ? "gotit" : "sit", () => arrive(n, pass, b)); b.className = "big"; const p = document.createElement("p"); p.className = "fine"; p.textContent = me ? "" : t("sitf"); if (!me) $("acts").append(p); act("lampb", lampform); return; }
    const b = act("lampb", lampform); b.className = "big"; act("share", (e) => copy(linkto(n), e.target)); act("report", async (e) => { e.target.disabled = true; await call("", { do: "report", n }); e.target.textContent = t("reported"); });
  }
  const keepLamps = (v) => { lamps = v.slice(0, 24); store.set("desks-lamps", lamps.length ? lamps : null); };
  async function unlamp(q) { const d = await call("", { do: "leave", n: q.n, key: q.key }); if (!d || (!d.ok && d.why !== "key")) return say(bad(d)); keepLamps(lamps.filter((x) => x.n !== q.n)); const f = floors.get(at(q.n).f); if (d.ok) { if (f) f.map.delete(q.n); lamp(); say(t("offdone")); shut(); } else load(at(q.n).f, true); counts(); }
  async function arrive(n, pass, b) {
    wake(); b.disabled = true; const sits = !me, d = await call("", { do: "got", n, pass, sit: sits }); if (!d || !d.ok) { b.disabled = false; say(bad(d)); if (d && (d.why === "key" || d.why === "taken")) { guest = null; store.set("desks-for", null); load(at(n).f, true); } return; }
    const row = desk(n), f = floors.get(at(n).f); if (!gifts.has(n)) gifts.set(n, { by: row.by, because: row.because, got: Math.floor(Date.now() / 1000) }); guest = null; store.set("desks-for", null); if (!sits) { say(t("gotsaid", row.by)); hi(); return paint(); }
    keep({ n, key: d.key, when: Date.now() }); if (f) f.map.set(n, { name: row.name, line: "", thing: row.thing, kind: "person", at: row.at, in: 1 }); pops.set(n, performance.now()); lamp(); setTimeout(hi, 260); say(t("gotsaid", row.by)); paint(); P.scrollTop = 0; redraw();
  }
  async function saw() { // have any of them got here?
    const open_ = lamps.filter((q) => !q.got); if (!open_.length || document.hidden) return; const d = await call(`?lamps=${open_.map((q) => q.n).join(",")}`); if (!d || !d.ok) return; const now_ = new Map(d.lamps.map(([n, , got]) => [n, got])), news = open_.filter((q) => now_.get(q.n)); if (!news.length) return;
    keepLamps(lamps.map((q) => now_.get(q.n) ? { ...q, got: now_.get(q.n) } : q)); say(t("sawit", news[0].name)); hi(); if (leaving) lampform();
  }
  const darkSeat = () => { let f = 0; for (let i = 0; i < 60; i++) { f = 1 + Math.floor(Math.random() * 999); if (!onFloor(f)) break; } return num(f, Math.floor(Math.random() * 1000), Math.floor(Math.random() * 1000)); };
  $("lampf").addEventListener("submit", async (e) => {
    e.preventDefault(); wake(); const name = $("whom").value.trim(), by = $("from").value.trim(), typed = $("numb").value.replace(/[^\d]/g, ""), err = $("lerr"), b = $("lampgo"), why = W[L].why; err.textContent = ""; if (!name || [...name].length > 24) { err.textContent = why.name; $("whom").focus(); return; } if ([...by].length > 24) { err.textContent = why.by; $("from").focus(); return; } if (why_ < 0) { err.textContent = why.because; return; } if (typed && Number(typed) > MAX) { err.textContent = why.number; $("numb").focus(); return; }
    b.disabled = true; b.textContent = t("sitting"); const thing = [0, 2, 4, 5, 12, 17, 10, 7][Math.floor(Math.random() * 8)], because = why_; let n = typed ? Number(typed) : darkSeat(), d = await call("", { do: "lamp", n, name, by, because, thing }); if (d && d.why === "taken" && !typed) { n = darkSeat(); d = await call("", { do: "lamp", n, name, by, because, thing }); }
    if (!d || !d.ok) { b.disabled = false; b.textContent = t("lampgo"); err.textContent = bad(d); return; }
    keepLamps([{ n, name, key: d.key, pass: d.pass }, ...lamps]); const p = at(n), row = { name, line: "", thing, kind: "lamp", at: Math.floor(Date.now() / 1000), in: 0, by, because }, set = async () => { const f = await load(p.f) || floors.get(p.f) || { map: new Map(), when: Date.now() }; f.map.set(n, row); f.when = Date.now(); floors.set(p.f, f); };
    lights.total++; lights.lamps = (lights.lamps || 0) + 1; lights.floors[p.f] = (lights.floors[p.f] || 0) + 1; flash = { f: p.f, t: performance.now() }; why_ = -1; shut(); tally(); lamp(); redraw(); await set(); setTimeout(() => { const f = floors.get(p.f); f.map.delete(n); visit(n, true); const wait = setInterval(() => { if (go_ || fly || view !== "floor" || floor !== p.f) return; clearInterval(wait); f.map.set(n, row); pops.set(n, performance.now()); lamp(); open(n); redraw(); }, 60); }, view === "building" && !calm.matches ? 900 : 0);
  });
  function toys() { const w = $("things"); if (!w.children.length) window.DeskThings.forEach(([name], i) => { const b = document.createElement("button"), c = box(16, 16); b.type = "button"; b.title = name; b.setAttribute("aria-label", name); c.getContext("2d").drawImage(things[i], 0, 0); b.append(c); b.addEventListener("click", () => { pickThing = i; toys(); }); w.append(b); }); [...w.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === pickThing))); }
  const bad = (d) => (d && W[L].why[d.why]) || W[L].why.off, keep = (v) => { me = v; store.set("desks-me", v); $("mine").hidden = !v; };
  $("sit").addEventListener("submit", async (e) => {
    e.preventDefault(); wake(); const n = sel, name = $("name").value.trim(), line = $("note").value.trim(), b = $("sitb"), err = $("err"); err.textContent = ""; if (!name || [...name].length > 24) { err.textContent = W[L].why.name; $("name").focus(); return; } if ([...line].length > 60) { err.textContent = W[L].why.line; $("note").focus(); return; }
    b.disabled = true; b.textContent = t("sitting"); const was = editing, d = await call("", was ? { do: "change", n, key: me.key, name, line, thing: pickThing } : { do: "sit", n, name, line, thing: pickThing }); if (!d || !d.ok) { b.disabled = false; b.textContent = t(was ? "save" : "sit"); err.textContent = bad(d); if (d && d.why === "taken") load(at(n).f, true); return; }
    const f = floors.get(at(n).f) || { map: new Map(), when: Date.now() }, old = f.map.get(n) || {}; if (!was) keep({ n, key: d.key, when: Date.now() }); f.map.set(n, { name, line, thing: pickThing, kind: "person", at: old.at || Math.floor(Date.now() / 1000), in: 1 }); floors.set(at(n).f, f); editing = false; if (!was) { pops.set(n, performance.now()); lamp(); lights.total++; lights.floors[at(n).f] = (lights.floors[at(n).f] || 0) + 1; } paint(); P.scrollTop = 0; redraw();
  });
  async function move(to) { wake(); const from = me.n, d = await call("", { do: "move", n: from, key: me.key, to }); if (!d || !d.ok) { say(bad(d)); if (d && d.why === "key") keep(null); paint(); return; } const a = floors.get(at(from).f), row = a && a.map.get(from), f = floors.get(at(to).f) || { map: new Map(), when: Date.now() }; if (a) a.map.delete(from); f.map.set(to, { name: row ? row.name : "…", line: row ? row.line : "", thing: row ? row.thing : 0, kind: "person", at: row ? row.at : Math.floor(Date.now() / 1000), in: 1 }); floors.set(at(to).f, f); keep({ ...me, n: to, when: Date.now() }); pops.set(to, performance.now()); lamp(); paint(); redraw(); load(at(to).f, true); }
  function leave() { const a = $("acts"); a.replaceChildren(); const p = document.createElement("p"); p.className = "says"; p.style.width = "100%"; p.textContent = t("sure"); a.append(p); act("yes", async () => { const n = me.n, d = await call("", { do: "leave", n, key: me.key }); if (!d || !d.ok) { say(bad(d)); if (d && d.why === "key") keep(null); paint(); return; } const f = floors.get(at(n).f); if (f) f.map.delete(n); keep(null); lamp(); say(t("gone")); shut(); counts(); }); act("stay", paint); }

  // ---- finding somewhere to sit
  async function empties() { // the chairs next to people who are really here, newest first. not 90,245,xxx (el segundo's zip code): those get handed out on paper
    const c = [...(lights.latest || []).map((q) => q[0])].flatMap((n) => beside(n)).filter((n) => Math.floor(n / 1000) !== 90245); for (const n of c.sort(() => Math.random() - .5).slice(0, 6)) { const d = await call(`?n=${n}`); if (d && d.ok && !d.desk) return n; } return null;
  }
  async function findOne() { wake(); if (me) return visit(me.n); const b = $("find"); b.disabled = true; const n = Math.random() < .75 ? await empties() : null; b.disabled = false; visit(n || 1000 + Math.floor(Math.random() * 320)); }
  $("find").addEventListener("click", findOne); $("lampb").addEventListener("click", () => { wake(); lampform(); }); $("near").addEventListener("click", async () => { wake(); const n = await empties(); visit(n || 1000 + Math.floor(Math.random() * 320)); });
  $("any").addEventListener("click", () => { wake(); visit(1000 + Math.floor(Math.random() * (MAX - 1000))); }); $("mine").addEventListener("click", () => { wake(); if (me) visit(me.n); }); $("up").addEventListener("click", () => outside()); $("x").addEventListener("click", () => { shut(); cv.focus({ preventScroll: true }); });
  $("go").addEventListener("submit", (e) => { e.preventDefault(); wake(); const n = Number($("num").value.replace(/[^\d]/g, "")); if (!$("num").value.trim() || !Number.isInteger(n) || n > MAX) { say(W[L].why.number); return; } $("num").blur(); visit(n); });
  $("zin").addEventListener("click", () => view === "building" ? inside(focusF) : zoom(CSSW / 2, CSSH / 2, 1.8)); $("zout").addEventListener("click", () => zoom(CSSW / 2, CSSH / 2, 1 / 1.8));
  $("snd").addEventListener("click", () => { loud = !loud; store.set("desks-s", loud); if (loud) { wake(); lamp(); } label(); }); $("lang").addEventListener("change", () => { L = $("lang").value; store.set("desks-l", L); if (location.search) history.replaceState(null, "", location.pathname + location.hash); label(); });
  function label() { document.documentElement.lang = L === "zh" ? "zh-CN" : L; document.title = t("h1").replace(/[.。]$/, ""); document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t(e.dataset.t); }); $("lang").value = L; $("skyl").href = "../sky/" + (L === "en" ? "" : "?l=" + L); $("num").placeholder = com(8675309); $("snd").textContent = t(loud ? "snd" : "mute"); $("snd").setAttribute("aria-pressed", String(loud)); tally(); cv.setAttribute("aria-label", t(view === "building" ? "ariab" : "aria")); $("zout").hidden = $("up").hidden = view === "building"; $("mine").hidden = !me; if (!P.hidden) paint(); redraw(); }

  // ---- hands
  const ptr = new Map(); let start = null, moved = 0, pinch = 0, last = 0, vx = 0, vy = 0;
  cv.addEventListener("pointerdown", (e) => { wake(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) { start = { x: e.clientX, y: e.clientY }; moved = 0; vx = vy = 0; glide = null; if (fly && !fly.then) fly = null; } if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; } if (view === "building") { hov = hit(e.clientX, e.clientY); redraw(); } else { torch.x = e.clientX; torch.y = e.clientY; torch.on = 1; redraw(); } });
  cv.addEventListener("pointermove", (e) => {
    const p = ptr.get(e.pointerId); if (view === "building") { const h = hit(e.clientX, e.clientY); if (h !== hov) { hov = h; if (h !== null && h < 1000) focusF = h; redraw(); } cv.style.cursor = h === null ? "default" : "pointer"; if (p) { moved += Math.hypot(e.clientX - p.x, e.clientY - p.y); p.x = e.clientX; p.y = e.clientY; } return; }
    torch.x = e.clientX; torch.y = e.clientY; torch.on = 1; cv.style.cursor = ""; if (!p) return redraw(); const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (fly) return;
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); cam.x -= dx / 2 / cam.z; cam.y -= dy / 2 / cam.z; if (pinch) zoom((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch); pinch = d; return; }
    moved += Math.hypot(dx, dy); if (moved < 5) return; cv.classList.add("drag"); cam.x -= dx / cam.z; cam.y -= dy / cam.z; vx = mix(vx, dx, .5); vy = mix(vy, dy, .5); last = performance.now(); hold(); redraw();
  });
  const up = (e) => {
    if (!ptr.delete(e.pointerId)) return; pinch = 0; cv.classList.remove("drag"); if (e.type === "pointercancel" || ptr.size) return;
    if (moved < 8 && start) { const px = e.clientX, py = e.clientY; if (view === "building") { const f = hit(px, py); if (f !== null) inside(f); return; } if (go_ || fly) return; const cw = CW * cam.z, s = Math.floor(((px - CSSW / 2) / cam.z + cam.x) / CW), r = Math.floor(((py - CSSH / 2) / cam.z + cam.y) / CH); if (s < 0 || r < 0 || s >= rowsN || r >= rowsN) return shut(); if (cw >= 26) { const n = num(floor, r, s); sel = n; travel(aim(n)); open(n); } else travel({ x: (s + .5) * CW, y: (r + .5) * CH, z: clamp(cam.z * 9, 30 / CW * 2.4, near() * .8) }); return; }
    if (view === "floor" && !calm.matches && performance.now() - last < 60 && Math.hypot(vx, vy) > 2) { glide = { x: vx, y: vy }; kick(); }
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !ptr.size) { torch.on = 0; if (view === "building") hov = null; redraw(); } });
  cv.addEventListener("wheel", (e) => { e.preventDefault(); if (view === "building") { if (e.deltaY < -4 && !go_) inside(hov === null ? focusF : hov); return; } if (go_ || fly) return; zoom(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 24 : 1), -160, 160) * .0026)); }, { passive: false });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !P.hidden) { shut(); cv.focus({ preventScroll: true }); return; } if (document.activeElement !== cv || e.metaKey || e.ctrlKey || e.altKey) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (view === "building") { if (d) { e.preventDefault(); focusF = clamp(focusF + d[0] - d[1] * bl.cols, 0, 999); hov = focusF; redraw(); } else if (e.key === "Enter" || e.key === "+" || e.key === "=") { e.preventDefault(); inside(hov === null ? focusF : hov); } return; }
    if (d) { e.preventDefault(); if (fly && fly.then) return; let s, r; if (sel === null) { s = Math.floor(cam.x / CW); r = Math.floor(cam.y / CH); } else { const p = at(sel); s = p.s + d[0]; r = p.r + d[1]; } sel = num(floor, clamp(r, 0, rowsN - 1), clamp(s, 0, rowsN - 1)); travel(aim(sel)); const q = desk(sel); cv.setAttribute("aria-label", `${com(sel)}. ${q.state === "lamp" ? t("lampfor", q.name) : lit(q.state) ? t("of", q.name) : t(q.state === "kept" ? "kept" : "empty")}`); if (!P.hidden) open(sel); } else if (e.key === "Enter" && sel !== null) { e.preventDefault(); open(sel, true); } else if (e.key === "+" || e.key === "=") zoom(CSSW / 2, CSSH / 2, 1.5); else if (e.key === "-") zoom(CSSW / 2, CSSH / 2, 1 / 1.5);
  });

  // ---- start
  function resize() { CSSW = innerWidth; CSSH = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(CSSW * dpr); cv.height = Math.round(CSSH * dpr); tile = null; sheets.clear(); layout(); if (view === "floor") hold(); redraw(); }
  addEventListener("resize", resize); if (document.fonts) document.fonts.ready.then(redraw);
  function route() {
    const h = location.hash.slice(1), k = /^me=(\d{1,10})\.([\w-]{20,80})$/.exec(h); if (k) { keep({ n: +k[1], key: k[2], when: 0 }); history.replaceState(null, "", `#${k[1]}`); return visit(+k[1]); }
    const q = new URLSearchParams(location.search).get("for"); if (h === "lamp") { history.replaceState(null, "", location.pathname); return view === "floor" ? outside(lampform) : lampform(); }
    const n = Number(h.replace(/,/g, "")); if (/^[\d,]{1,13}$/.test(h) && n <= MAX && n !== sel) { if (q && /^[\w-]{8,24}$/.test(q)) { guest = { n, pass: q }; store.set("desks-for", guest); history.replaceState(null, "", `${location.pathname}#${n}`); } visit(n); }
  }
  addEventListener("hashchange", route); resize(); label();
  fetch("kept.json").then((r) => r.json()).then((d) => { kept = d.kept || {}; keptN = Object.keys(kept).length; }).catch(() => {}).finally(() => { counts(); label(); route(); });
  const beat = () => { if (me && !document.hidden) { const n = me.n; call("", { do: "in", n, key: me.key }).then((d) => { if (d && d.ok) hear(n, d.waves); }); } }; setTimeout(beat, 4000); setInterval(beat, 240000); setTimeout(saw, 2500); setInterval(saw, 300000); let stir = Date.now(), due = stir + 30000; for (const e of ["pointerdown", "keydown", "wheel"]) addEventListener(e, () => { if (Date.now() - stir > 120000) due = 0; stir = Date.now(); }, { passive: true });
  setInterval(() => { if (document.hidden || go_ || fly || Date.now() < due) return; due = Date.now() + (Date.now() - stir < 120000 ? 30000 : 150000); if (view === "floor") load(floor, true); else counts(); }, 5000); // often while somebody's looking around, now and then once they've stopped
  window.desks = { visit, inside, outside, lampform, cam, draw: redraw }; // for the film
})();
