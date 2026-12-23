"""a free commercial for AwlwlKO, by @zabo_Lasagesse. what it does is in his own words, from the form and from his posts of september 2026.
(shot, speaker, what's said, the pause after)"""
LINK, BY = 'awlwlko.vercel.app', '@zabo_Lasagesse'
CAST = {'en': {'host': ('af_heart', 1.0, 'en-us'), 'fast': ('am_onyx', 1.42, 'en-us')}, 'fr': {'host': ('ff_siwis', 1.0, 'fr-fr'), 'fast': ('ff_siwis', 1.36, 'fr-fr')}}
SAY = {
 'en': [
  ('neighbor', 'host', "And now, a word from a neighbor.", .45),
  ('little', 'host', "You've got some tez, and they're working. They make a little more tez.", .3),
  ('little', 'host', "How much is a little?", .5),
  ('name', 'host', "This tells you. That's its name.", .25),
  ('name', 'host', "We didn't want to say it wrong.", .5),
  ('flaps', 'host', "It shows what they're making, in dollars, euros, or C F A francs.", .5),
  ('free', 'host', "It's free. There's no account, and no wallet to connect.", .55),
  ('zabo', 'host', "Built by Ivorians. Ask for Zabo.", .5),
  ('fine', 'fast', "Rewards go up and down. The office hasn't tried it, and would like to. Nobody ever needs your secret words.", .3),
 ],
 'fr': [
  ('neighbor', 'host', "Et maintenant, un mot d'un voisin.", .45),
  ('little', 'host', "Vous avez des tez, et ils travaillent. Ils rapportent un petit peu.", .3),
  ('little', 'host', "Un petit peu, c'est combien ?", .5),
  ('name', 'host', "Ça vous le dit. C'est son nom.", .25),
  ('name', 'host', "On ne voulait pas mal le prononcer.", .5),
  ('flaps', 'host', "Ça montre ce qu'ils rapportent, en francs C F A, en euros, ou en dollars.", .5),
  ('free', 'host', "C'est gratuit. Pas de compte, et pas de portefeuille à connecter.", .55),
  ('zabo', 'host', "Fait par des Ivoiriens. Demandez Zabo.", .5),
  ('fine', 'fast', "Les récompenses montent et descendent. Le bureau ne l'a pas encore essayé, et aimerait bien. Personne n'a jamais besoin de vos mots secrets.", .3),
 ]}
X = {
 'en': dict(neighbor=['a word from', 'a neighbor.'], tag='a free commercial', little=['how much is', 'a little?'], dim='a little', wrong="we didn't want to say it wrong.",
   flaps=['some dollars.', 'some euros.', 'some CFA francs.'], flapt='what your tez are making', free=['free.', 'no account.', 'no wallet to connect.'], stay=["i'll", 'stay here.'],
   zabo=['built by', 'ivorians.'], ask='ask for zabo.', fine=['rewards go up and down.', "the office hasn't tried it", 'and would like to.', 'nobody ever needs', 'your secret words.'], end="that was thirty seconds. they're free.", by='by zabo'),
 'fr': dict(neighbor=["un mot d'un", 'voisin.'], tag='une publicité gratuite', little=['un petit peu,', "c'est combien ?"], dim='un petit peu', wrong='on ne voulait pas mal le prononcer.',
   flaps=['des francs CFA.', 'des euros.', 'des dollars.'], flapt='ce que vos tez rapportent', free=['gratuit.', 'pas de compte.', 'pas de portefeuille à connecter.'], stay=['je reste', 'ici.'],
   zabo=['fait par', 'des ivoiriens.'], ask='demandez zabo.', fine=['les récompenses montent et descendent.', "le bureau ne l'a pas encore essayé", 'et aimerait bien.', "personne n'a jamais besoin", 'de vos mots secrets.'], end="c'était trente secondes. c'est gratuit.", by='par zabo'),
}
# where in the line each thing's said, as a share of its length
FLIP = {'en': (.40, .56, .76), 'fr': (.42, .63, .82)}
POP = {'en': (.06, .30, .62), 'fr': (.05, .26, .53)}
ASK = {'en': .60, 'fr': .61}
