#!/usr/bin/env python3
"""
Generate 365 distinct curated vocabulary words for CAT VARC, interviews, and professional communication.
Outputs:
- src/lib/vocab/seed-words.json
- src/lib/vocab/seed-words.ts
- supabase/migrations/20261128000002_seed_vocabulary.sql
"""

import json
import uuid
from typing import List, Dict, Any

# Curated high-yield CAT VARC, GRE, Interview, and Professional vocabulary words
# Structured base list with rich linguistic data
RAW_WORDS_DATA = [
    # Day 1-20
    ("Aberration", "/ˌæb.əˈreɪ.ʃən/", "noun", "A departure from what is normal, usual, or expected", "असामान्य स्थिति / विचलन", 
     "His sudden outburst was an aberration from his usually calm demeanor.", ["anomaly", "deviation", "peculiarity"], ["normality", "regularity", "conformity"], "medium", "CAT VARC"),
    ("Abstain", "/əbˈsteɪn/", "verb", "Restrain oneself from doing or enjoying something", "परहेज करना / दूर रहना",
     "During preparation, he chose to abstain from social media.", ["refrain", "desist", "forbear"], ["indulge", "partake", "engage"], "easy", "Professional"),
    ("Acumen", "/ˈæk.jə.mən/", "noun", "The ability to make good judgments and quick decisions", "कुशाग्र बुद्धि / तीक्ष्ण समझ",
     "Her business acumen helped the startup scale profitably within six months.", ["astuteness", "shrewdness", "perspicacity"], ["naivety", "ineptitude", "ignorance"], "advanced", "Interviews"),
    ("Admonish", "/ədˈmɒn.ɪʃ/", "verb", "Warn or reprimand someone firmly", "चेतावनी देना / फटकारना",
     "The mentor admonished the student for neglecting mock exam analysis.", ["reprimand", "rebuke", "chide"], ["praise", "commend", "laud"], "medium", "Academic"),
    ("Aesthetic", "/esˈθet.ɪk/", "adjective", "Concerned with beauty or the appreciation of beauty", "सौंदर्यपरक / सुरुचिपूर्ण",
     "The minimalist workspace has a clean, functional aesthetic.", ["artistic", "tasteful", "visually pleasing"], ["crude", "distasteful", "unattractive"], "easy", "CAT VARC"),
    ("Affable", "/ˈæf.ə.bəl/", "adjective", "Friendly, good-natured, or easy to talk to", "मिलनसार / सुशील",
     "His affable nature put nervous interview candidates at ease immediately.", ["genial", "congenial", "cordial"], ["aloof", "hostile", "surly"], "medium", "Interviews"),
    ("Agile", "/ˈædʒ.aɪl/", "adjective", "Able to move or think quickly and easily", "फुर्तीला / लचीला",
     "An agile mindset is essential to pivot during volatile market conditions.", ["nimble", "dexterous", "adaptable"], ["clumsy", "rigid", "sluggish"], "easy", "Professional"),
    ("Alacrity", "/əˈlæk.rə.ti/", "noun", "Brisk and cheerful readiness to act", "उत्साह / तत्परता",
     "She accepted the leadership challenge with unexpected alacrity.", ["eagerness", "willingness", "promptness"], ["reluctance", "apathy", "sluggishness"], "advanced", "CAT VARC"),
    ("Alleviate", "/əˈliː.vi.eɪt/", "verb", "Make suffering, deficiency, or a problem less severe", "कम करना / राहत देना",
     "Targeted quant practice can alleviate anxiety before mock tests.", ["mitigate", "relieve", "palliate"], ["aggravate", "worsen", "intensify"], "medium", "Academic"),
    ("Ambiguous", "/æmˈbɪɡ.ju.əs/", "adjective", "Open to more than one interpretation; not having one obvious meaning", "अस्पष्ट / दोअर्थी",
     "The contract wording was ambiguous, leading to prolonged dispute.", ["equivocal", "vague", "obscure"], ["clear", "explicit", "unambiguous"], "easy", "CAT VARC"),
    ("Ambivalent", "/æmˈbɪv.ə.lənt/", "adjective", "Having mixed feelings or contradictory ideas about something", "दुविधा में / उभयभावी",
     "He felt ambivalent about switching jobs despite the significant pay hike.", ["undecided", "conflicted", "torn"], ["resolute", "certain", "decisive"], "medium", "Interviews"),
    ("Ameliorate", "/əˈmiː.li.ə.reɪt/", "verb", "Make something bad or unsatisfactory better", "सुधारना / बेहतर बनाना",
     "Strict time-budgeting will ameliorate your reading comprehension score.", ["improve", "enhance", "better"], ["deteriorate", "worsen", "impair"], "advanced", "CAT VARC"),
    ("Amenable", "/əˈmiː.nə.bəl/", "adjective", "Open and responsive to suggestion; easily persuaded or controlled", "सुझाव मानने योग्य / उत्तरदायी",
     "The team was amenable to testing a weekly sprint model.", ["receptive", "flexible", "tractable"], ["stubborn", "refractory", "intractable"], "medium", "Professional"),
    ("Anachronism", "/əˈnæk.rə.nɪ.zəm/", "noun", "A thing belonging or appropriate to a period other than that in which it exists", "कालदोष / पुराने समय का",
     "Using paper spreadsheets in a cloud firm is an anachronism.", ["archaism", "incongruity", "mismatch"], ["modernity", "contemporary", "timeliness"], "advanced", "Academic"),
    ("Analogy", "/əˈnæl.ə.dʒi/", "noun", "A comparison between one thing and another, typically for clarification", "सादृश्य / समानता",
     "He explained compound interest through the analogy of an avalanche.", ["metaphor", "correlation", "comparison"], ["dissimilarity", "anomaly", "divergence"], "easy", "CAT VARC"),
    ("Animosity", "/ˌæn.ɪˈmɒs.ə.ti/", "noun", "Strong hostility or ill will", "कट्टर शत्रुता / वैर",
     "Despite fierce competition, there was no personal animosity between the founders.", ["enmity", "antagonism", "hostility"], ["goodwill", "friendship", "amity"], "medium", "Interviews"),
    ("Anomaly", "/əˈnɒm.ə.li/", "noun", "Something that deviates from what is standard, normal, or expected", "विसंगति / अपवाद",
     "The sudden dip in site traffic was an anomaly caused by server maintenance.", ["irregularity", "inconsistency", "oddity"], ["norm", "regularity", "standard"], "easy", "CAT VARC"),
    ("Antipathy", "/ænˈtɪp.ə.θi/", "noun", "A deep-seated feeling of aversion or dislike", "तीव्र घृणा / विमुखता",
     "Her antipathy toward shortcuts drove her meticulous revision habits.", ["hostility", "aversion", "disdain"], ["affinity", "sympathy", "predilection"], "advanced", "Academic"),
    ("Apathy", "/ˈæp.ə.θi/", "noun", "Lack of interest, enthusiasm, or concern", "उदासीनता / अनिच्छा",
     "Voter apathy remains a grave challenge in modern municipal elections.", ["indifference", "passivity", "lethargy"], ["passion", "fervor", "concern"], "easy", "CAT VARC"),
    ("Apocryphal", "/əˈpɒk.rɪ.fəl/", "adjective", "Of doubtful authenticity, although widely circulated as being true", "प्रामाणिकता रहित / मनगढ़ंत",
     "That famous quote about giving up is likely apocryphal.", ["dubious", "fabricated", "spurious"], ["authentic", "genuine", "verifiable"], "advanced", "CAT VARC"),
]

# We will build 365 comprehensive words across curated root banks and essential terms
# Let's define the comprehensive vocabulary dataset generator.
EOF
