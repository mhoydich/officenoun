"""who gets to 2027 when. the names are ours, the hours come from the time zone list, never from here."""
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
AT = datetime(2026, 12, 31, 18, tzinfo=timezone.utc)
PLACES = [
    ('kiritimati', 'Pacific/Kiritimati'), ('the chatham islands', 'Pacific/Chatham'),
    ('auckland', 'Pacific/Auckland'), ('samoa', 'Pacific/Apia'), ('tonga', 'Pacific/Tongatapu'), ('tokelau', 'Pacific/Fakaofo'),
    ('fiji', 'Pacific/Fiji'), ('tuvalu', 'Pacific/Funafuti'), ('the marshall islands', 'Pacific/Majuro'), ('nauru', 'Pacific/Nauru'), ('kamchatka', 'Asia/Kamchatka'),
    ('sydney', 'Australia/Sydney'), ('melbourne', 'Australia/Melbourne'), ('honiara', 'Pacific/Guadalcanal'), ('nouméa', 'Pacific/Noumea'), ('vanuatu', 'Pacific/Efate'),
    ('adelaide', 'Australia/Adelaide'), ('broken hill', 'Australia/Broken_Hill'),
    ('brisbane', 'Australia/Brisbane'), ('port moresby', 'Pacific/Port_Moresby'), ('guam', 'Pacific/Guam'), ('vladivostok', 'Asia/Vladivostok'),
    ('darwin', 'Australia/Darwin'),
    ('tokyo', 'Asia/Tokyo'), ('seoul', 'Asia/Seoul'), ('pyongyang', 'Asia/Pyongyang'), ('dili', 'Asia/Dili'), ('palau', 'Pacific/Palau'),
    ('eucla', 'Australia/Eucla'),
    ('shanghai', 'Asia/Shanghai'), ('manila', 'Asia/Manila'), ('singapore', 'Asia/Singapore'), ('hong kong', 'Asia/Hong_Kong'), ('taipei', 'Asia/Taipei'), ('kuala lumpur', 'Asia/Kuala_Lumpur'), ('perth', 'Australia/Perth'), ('ulaanbaatar', 'Asia/Ulaanbaatar'),
    ('jakarta', 'Asia/Jakarta'), ('bangkok', 'Asia/Bangkok'), ('ho chi minh city', 'Asia/Ho_Chi_Minh'), ('phnom penh', 'Asia/Phnom_Penh'), ('vientiane', 'Asia/Vientiane'),
    ('yangon', 'Asia/Yangon'), ('the cocos islands', 'Indian/Cocos'),
    ('dhaka', 'Asia/Dhaka'), ('bishkek', 'Asia/Bishkek'), ('thimphu', 'Asia/Thimphu'),
    ('kathmandu', 'Asia/Kathmandu'),
    ('delhi', 'Asia/Kolkata'), ('mumbai', 'Asia/Kolkata'), ('colombo', 'Asia/Colombo'),
    ('karachi', 'Asia/Karachi'), ('tashkent', 'Asia/Tashkent'), ('almaty', 'Asia/Almaty'), ('malé', 'Indian/Maldives'), ('dushanbe', 'Asia/Dushanbe'),
    ('kabul', 'Asia/Kabul'),
    ('dubai', 'Asia/Dubai'), ('baku', 'Asia/Baku'), ('tbilisi', 'Asia/Tbilisi'), ('yerevan', 'Asia/Yerevan'), ('mauritius', 'Indian/Mauritius'),
    ('tehran', 'Asia/Tehran'),
    ('istanbul', 'Europe/Istanbul'), ('nairobi', 'Africa/Nairobi'), ('riyadh', 'Asia/Riyadh'), ('baghdad', 'Asia/Baghdad'), ('addis ababa', 'Africa/Addis_Ababa'), ('moscow', 'Europe/Moscow'), ('kampala', 'Africa/Kampala'),
    ('cairo', 'Africa/Cairo'), ('johannesburg', 'Africa/Johannesburg'), ('athens', 'Europe/Athens'), ('kyiv', 'Europe/Kyiv'), ('beirut', 'Asia/Beirut'), ('harare', 'Africa/Harare'), ('helsinki', 'Europe/Helsinki'),
    ('lagos', 'Africa/Lagos'), ('paris', 'Europe/Paris'), ('berlin', 'Europe/Berlin'), ('rome', 'Europe/Rome'), ('madrid', 'Europe/Madrid'), ('kinshasa', 'Africa/Kinshasa'), ('algiers', 'Africa/Algiers'), ('amsterdam', 'Europe/Amsterdam'),
    ('london', 'Europe/London'), ('accra', 'Africa/Accra'), ('lisbon', 'Europe/Lisbon'), ('dakar', 'Africa/Dakar'), ('casablanca', 'Africa/Casablanca'), ('reykjavik', 'Atlantic/Reykjavik'),
    ('praia', 'Atlantic/Cape_Verde'), ('the azores', 'Atlantic/Azores'),
    ('nuuk', 'America/Nuuk'), ('fernando de noronha', 'America/Noronha'), ('south georgia', 'Atlantic/South_Georgia'),
    ('são paulo', 'America/Sao_Paulo'), ('buenos aires', 'America/Argentina/Buenos_Aires'), ('santiago', 'America/Santiago'), ('montevideo', 'America/Montevideo'),
    ("st. john's", 'America/St_Johns'),
    ('caracas', 'America/Caracas'), ('la paz', 'America/La_Paz'), ('san juan', 'America/Puerto_Rico'), ('halifax', 'America/Halifax'), ('manaus', 'America/Manaus'),
    ('new york', 'America/New_York'), ('toronto', 'America/Toronto'), ('lima', 'America/Lima'), ('bogotá', 'America/Bogota'), ('kingston', 'America/Jamaica'), ('havana', 'America/Havana'),
    ('mexico city', 'America/Mexico_City'), ('chicago', 'America/Chicago'), ('guatemala city', 'America/Guatemala'), ('calgary', 'America/Edmonton'),
    ('denver', 'America/Denver'), ('phoenix', 'America/Phoenix'), ('vancouver', 'America/Vancouver'),
    ('el segundo', 'America/Los_Angeles'), ('tijuana', 'America/Tijuana'), ('seattle', 'America/Los_Angeles'), ('pitcairn', 'Pacific/Pitcairn'),
    ('anchorage', 'America/Anchorage'), ('the gambier islands', 'Pacific/Gambier'),
    ('the marquesas', 'Pacific/Marquesas'),
    ('honolulu', 'Pacific/Honolulu'), ('tahiti', 'Pacific/Tahiti'), ('rarotonga', 'Pacific/Rarotonga'),
    ('pago pago', 'Pacific/Pago_Pago'), ('niue', 'Pacific/Niue'),
]


def offset(zone): return AT.astimezone(ZoneInfo(zone)).utcoffset().total_seconds() / 3600


def midnights():
    out = {}
    for name, zone in PLACES: out.setdefault(offset(zone), []).append(name)
    return dict(sorted(out.items(), reverse=True))


if __name__ == '__main__':
    import json
    people = {float(k): v for k, v in json.load(open('people.json')).items()}; total, run = sum(people.values()), 0; m = midnights(); print(len(m), 'midnights; missing', set(people) - set(m))
    for o, names in m.items():
        run += people.get(o, 0); h = -o; utc = datetime(2027, 1, 1, tzinfo=timezone.utc).timestamp() + h * 3600; pt = datetime.fromtimestamp(utc, ZoneInfo('America/Los_Angeles'))
        print(f'{o:+6.2f}  {pt:%b %d %H:%M} pt  {100 * run / total:5.1f}%  ', ', '.join(names))
