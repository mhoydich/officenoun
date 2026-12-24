// the badges. a circle with a solid border, and one thing in the middle. "when" gets what you typed and when it was.
(() => {
  const has = (re) => (c) => re.test(c.text), H = (a, b) => (c) => c.hour >= a && c.hour < b, on = (m, d) => (c) => c.month === m && c.date === d;
  window.BADGES = [
    ["once", "TURNED UP", "ONCE", "#ffe08a", "#c92c12", "check in once", () => true],
    ["coffee", "GOT A COFFEE", "IT’S A START", "#e9c9a4", "#6b3a1f", "somewhere with coffee", has(/coffee|caf[eéè]|espresso|latte|starbucks|peet|kaffee|咖啡|カフェ|コーヒー|커피|카페|кофе/i)],
    ["early", "UP EARLY", "FOR ONCE", "#ffd0a8", "#c05a1c", "before seven", H(4, 7)],
    ["late", "STILL UP", "GO TO BED", "#b9b4f2", "#2a2470", "after midnight", H(0, 4)],
    ["water", "SAW THE WATER", "STILL THERE", "#a9dcf0", "#14527f", "by some water", has(/beach|ocean|\bsea\b|lake|river|pier|harbou?r|\bbay\b|pond|surf|playa|praia|strand|海|湖|바다/i)],
    ["bench", "SAT DOWN", "OUTSIDE", "#bfe3a8", "#2c6b34", "a park, or a bench", has(/\bpark\b|bench|garden|trail|woods|forest|hill|parque|公园|公園|공원/i)],
    ["home", "AT HOME", "THAT COUNTS", "#ffc9d2", "#a8324e", "home", has(/\bhome\b|\bbed\b|couch|sofa|kitchen|my place|\bcasa\b|zuhause|家|집/i)],
    ["house", "SOMEBODY’S HOUSE", "SHOES OFF", "#d8e8c8", "#7a4a1f", "somebody else’s house", has(/\b(mom|mum|dad|grandma|grandpa|nana|aunt|uncle|friend|parents|in-laws?|brother|sister)\b|abuela|オカン|实家|實家/i)],
    ["work", "AT WORK", "NOBODY MINDS", "#c4d2f7", "#13204d", "work", has(/\bwork\b|office|\bdesk\b|meeting|warehouse|studio|trabajo|büro|公司|办公室|会社|회사/i)],
    ["food", "ATE SOMETHING", "HOT", "#ffd58a", "#b5331a", "somewhere with food", has(/pizza|taco|lunch|dinner|breakfast|brunch|restaurant|diner|bakery|burger|noodle|ramen|sushi|\bdeli\b|\bbar\b|\bpub\b|餐|饭|食堂|식당/i)],
    ["books", "THE LIBRARY", "SHH", "#e6d6f5", "#5a2e8c", "a library", has(/library|book ?(shop|store)|biblioteca|bibliothek|图书馆|図書館|도서관/i)],
    ["shop", "ONE THING", "CAME BACK WITH NINE", "#fde3c0", "#d1491f", "a shop", has(/\bshop|store|market|mall|target|costco|supermarket|trader joe|\btienda|超市|商店|スーパー|마트/i)],
    ["plane", "THE AIRPORT", "TWO HOURS EARLY", "#d6ecfb", "#3a5a86", "an airport", has(/airport|\bgate\b|terminal|\blax\b|\bjfk\b|runway|aeropuerto|flughafen|机场|空港|공항/i)],
    ["train", "ON A TRAIN", "OR A BUS", "#ffdf8c", "#1f6f5a", "a train, or a bus", has(/train|\bbus\b|subway|metro|tram|ferry|platform|station|tren|bahnhof|地铁|電車|駅|지하철/i)],
    ["car", "PARKED", "SOMEWHERE", "#d9dfe8", "#4a5568", "a parking lot", has(/\bcar\b|parking|garage|\blot\b|drive.?thr|traffic|停车/i)],
    ["wait", "WAITING", "THEY’LL CALL YOU", "#cfe8e4", "#2b7a78", "a waiting room", has(/dentist|doctor|\bdmv\b|bank|post office|waiting|\bline\b|queue|banco|牙医|歯医者/i)],
    ["sport", "DID A SPORT", "OR WATCHED", "#dff2a0", "#4c7a12", "a gym, or a court", has(/\bgym\b|court|pickleball|tennis|stadium|\bpool\b|yoga|track|field|bowling|golf|健身|ジム|헬스/i)],
    ["errands", "ERRANDS", "THREE IN A DAY", "#ffcfb8", "#8a3fa0", "three places in one day", (c) => c.today >= 3],
    ["usual", "THE USUAL", "THIRD TIME", "#c8f0dc", "#0f6b57", "the same place three times", (c) => c.here >= 3],
    ["mayor", "THE MAYOR", "OF THAT PLACE", "#ffd65c", "#6b2fb0", "the same place five times", (c) => c.mayor],
    ["nowhere", "NOWHERE", "IN PARTICULAR", "#ececec", "#77716a", "nowhere", has(/nowhere|anywhere|somewhere|^here$|don.?t know|no idea|lost|^\?+$/i)],
    ["space", "SPACE", "220 MILES UP", "#1b2a5c", "#e2572f", "very far up", has(/\bspace\b|\biss\b|\bmoon\b|\bmars\b|orbit|太空|宇宙|우주/i)],
    ["eve", "DECEMBER 24", "WAS THERE", "#c9efd8", "#b3261e", "on december 24", on(12, 24)],
    ["day", "DECEMBER 25", "ALSO THERE", "#ffd9d4", "#1d6b3c", "on december 25", on(12, 25)],
  ].map(([id, top, bottom, face, ring, hint, when], n) => ({ id, top, bottom, face, ring, hint, when, n }));
})();
