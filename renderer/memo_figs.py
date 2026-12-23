"""the elevator doors from memo 003, borrowed by the slates"""
import daypass
from floors import *
_a = daypass.art
def art(k):
    if k == 'doors': return f'<rect x="4" y="4" width="192" height="196" fill="{INK}"/><rect x="16" y="34" width="40" height="166" fill="{SUN}"/><rect x="144" y="34" width="40" height="166" fill="{SUN}"/><rect x="56" y="34" width="88" height="166" fill="{CREAM}"/><circle cx="100" cy="19" r="8" fill="{CORAL}"/>'
    return _a(k)
daypass.art = art
import vault_page; vault_page.art = art
