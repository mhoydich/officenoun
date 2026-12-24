"""one or two things to say at each midnight. every fact here was looked up or comes from the time zone list. (sources in NOTES.md)"""
import json
L = {
 14: [("kiritimati has a village called london, one called poland and one called banana. so london's in.", "基里蒂马蒂岛上有个村子叫伦敦，一个叫波兰，一个叫香蕉。所以伦敦已经到了。"), ("in 1995 the country moved the date line so it could all have the same day.", "1995年这个国家挪了日期变更线，好让全国过同一天。")],
 13.75: [("the chatham islands are forty-five minutes ahead of the rest of new zealand.", "查塔姆群岛比新西兰其他地方快四十五分钟。")],
 13: [("samoa skipped a whole friday in 2011 to be on this side of the line.", "2011年，萨摩亚跳过了一整个星期五，换到了线的这一边。"), ("american samoa's just over there. it gets the last midnight of all, in twenty-four hours.", "美属萨摩亚就在旁边。它排最后一个，还要二十四小时。")],
 12: [("fiji, tuvalu, nauru, the marshall islands, and a piece of russia.", "斐济、图瓦卢、瑙鲁、马绍尔群岛，还有俄罗斯的一角。")],
 11: [("sydney's in. there will have been fireworks.", "悉尼到了。应该放过烟花了。")],
 10.5: [("half past. broken hill is in new south wales and keeps south australia's time.", "半点。布罗肯希尔在新南威尔士州，却用南澳的时间。")],
 10: [("brisbane's an hour behind sydney all summer. it doesn't do daylight saving.", "布里斯班整个夏天都比悉尼慢一小时。它不用夏令时。")],
 9.5: [("darwin's in, by itself.", "达尔文到了，就它自己。")],
 9: [("in tokyo it's also reiwa 9.", "在东京，这也是令和九年。"), ("that's the first big one. the chairs are filling up.", "第一个大的。椅子快坐满了。")],
 8.75: [("eucla, western australia. thirty-seven people at the last count, and a midnight to themselves.", "西澳大利亚的尤克拉。上次数是三十七个人，独占一个午夜。"), ("it isn't official time. the road signs say so anyway.", "这不是官方时间。不过路牌上是这么写的。")],
 8: [("one in five of everybody, all at once.", "五分之一的人，一起到了。"), ("china's wide enough for five time zones and keeps one.", "中国宽得够分五个时区，只用一个。")],
 7: [("in bangkok it's 2570. we're behind.", "在曼谷，今年是2570年。我们落后了。"), ("this is indonesia's third midnight tonight.", "这是印度尼西亚今晚的第三个午夜。")],
 6.5: [("yangon and the cocos islands. half past again.", "仰光和科科斯群岛。又是半点。")],
 6: [("bangladesh has more people than russia, and they all came in at once.", "孟加拉国的人比俄罗斯还多，而且是一起到的。")],
 5.75: [("nepal's on five and three quarters. nobody else is.", "尼泊尔用的是五又四分之三。别人都不用。")],
 5.5: [("that's half of everybody. 2027 wins the vote.", "一半的人了。2027年赢了投票。"), ("one midnight, about one and a half billion people.", "一个午夜，大约十五亿人。")],
 5: [("all of kazakhstan's been on one time since 2024.", "从2024年起，整个哈萨克斯坦用同一个时间。")],
 4.5: [("kabul's in, by itself.", "喀布尔到了，就它自己。")],
 4: [("dubai, baku, tbilisi, yerevan and mauritius. that's a good table.", "迪拜、巴库、第比利斯、埃里温和毛里求斯。这一桌不错。")],
 3.5: [("in tehran it's 1405, and the new year's in march. good evening anyway.", "在德黑兰，今年是1405年，新年在三月。还是说一声晚上好。")],
 3: [("in addis ababa it's 2019. they changed over in september.", "在亚的斯亚贝巴，今年是2019年。他们九月就换过年了。"), ("nearly two thirds of everybody.", "快三分之二的人了。")],
 2: [("helsinki to cape town, the same minute.", "从赫尔辛基到开普敦，同一分钟。")],
 1: [("lagos, kinshasa, paris and berlin. that's a loud one.", "拉各斯、金沙萨、巴黎和柏林。这一拨很响。"), ("in spain they eat twelve grapes, one for each bong. we tried it with raisins.", "西班牙人吃十二颗葡萄，钟响一下吃一颗。我们用葡萄干试了试。")],
 0: [("the other london.", "另一个伦敦。"), ("this is the one all the others are counted from.", "其他的都是从这一个数起的。")],
 -1: [("the middle of the atlantic.", "大西洋中间。")],
 -2: [("more penguins than people in this one.", "这一拨里企鹅比人多。")],
 -3: [("in brazil they wear white for it. we've got one white shirt between us.", "巴西人过年穿白的。我们一共就一件白衬衫。")],
 -3.5: [("newfoundland's half an hour ahead of the rest of canada.", "纽芬兰比加拿大其他地方早半小时。")],
 -4: [("caracas and halifax. you'd want a coat for one of them.", "加拉加斯和哈利法克斯。去其中一个得带件大衣。")],
 -5: [("in new york a ball came down. it was meant to.", "纽约有个球掉下来了。本来就该掉。"), ("three hours. we've put the chairs out.", "还有三小时。我们把椅子摆好了。")],
 -6: [("mexico city and chicago. two hours.", "墨西哥城和芝加哥。还有两小时。")],
 -7: [("one more hour. somebody's found a hat.", "还有一小时。有人找到了一顶帽子。")],
 -8: [("us. sorry we took so long.", "我们。抱歉，来晚了。"), ("we share this one with pitcairn island. about fifty people. hello.", "我们和皮特凯恩岛一起到的。大约五十个人。你们好。")],
 -9: [("anchorage. three to go.", "安克雷奇。还剩三个。")],
 -9.5: [("the marquesas have this one to themselves.", "这一个，马克萨斯群岛独占。")],
 -10: [("honolulu's in. it stayed up.", "檀香山到了。它没睡。")],
 -11: [("samoa had this one yesterday. it's just over there.", "这一个，萨摩亚昨天就过了。它就在那边。"), ("that's everybody. you can all start.", "人齐了。可以开始了。")],
}
import sys; sys.path[:0] = ['/tmp/live/renderer/y27']
from places import midnights
m = midnights(); assert set(m) == set(L), set(m) ^ set(L)
json.dump({str(k): {'en': [a for a, _ in v], 'zh': [b for _, b in v]} for k, v in sorted(L.items(), reverse=True)}, open('/tmp/wk/y27/lines.json', 'w'), ensure_ascii=False, indent=1)
print(len(L), 'midnights,', sum(len(v) for v in L.values()), 'lines, longest', max(len(a) for v in L.values() for a, _ in v))
