"""Shared review date and curriculum tracks for every format."""
from datetime import datetime, timezone

REVIEWED = datetime(2026, 12, 24, tzinfo=timezone.utc)
REVIEW_DATE = REVIEWED.strftime('%d %B %Y').lstrip('0')

CLOUD_PREFIXES = ('16', '05', '17', '04', '18', '06', '19', '08', '20', '28')
FOUNDATION_PREFIXES = ('01', '21', '02', '22', '23', '25', '03', '10', '11', '33', '31', '32')

def is_cloud(module):
    return module['id'][:2] in CLOUD_PREFIXES

def track_key(module):
    prefix=module['id'][:2]
    if prefix in CLOUD_PREFIXES:return 'cloud'
    if prefix in FOUNDATION_PREFIXES:return 'foundation'
    return 'integration'

def ordered_modules(modules):
    def order(module):
        prefix=module['id'][:2]
        if prefix in CLOUD_PREFIXES:return (0,CLOUD_PREFIXES.index(prefix))
        if prefix in FOUNDATION_PREFIXES:return (1,FOUNDATION_PREFIXES.index(prefix))
        return (2,module['id'])
    return sorted(modules,key=order)

def catalog(modules):
    return {'primary': [m['id'] for m in modules if is_cloud(m)],
            'foundation': [m['id'] for m in modules if track_key(m)=='foundation'],
            'integration': [m['id'] for m in modules if track_key(m)=='integration'],
            'primaryTitle': 'ABAP Cloud / RAP / Clean Core',
            'supportingTitle': 'ABAP foundations and integration'}


# Anki's TSV importer identifies an existing note by its first field. Keep
# imported fronts stable when polishing a prompt in the app and handbook.
LEGACY_ANKI_PROMPTS = {
    "MODEL-02": "An approver may update organization A. Can an update move an order from A to B using only existing-instance authorization?",
    "OPS-11": "A remote approval succeeded, but the RAP caller timed out. How should an operator recover?",
    "OPS-18": "How would you communicate senior readiness when you can review code locally but cannot run SAP checks?",
    "CDS-03": "Association or join and how do you select cardinality?",
    "CDS-04": "Association versus composition in RAP?",
    "CDS-05": "What do interface composite consumption and projection mean?",
    "CDS-12": "Is a maintenance view a RAP view and how are defaults supplied?",
    "RAP-06": "Determination validation action or precheck?",
    "RAP-07": "How do FAILED REPORTED and MAPPED differ?",
    "RAP-10": "What do %cid %cid_ref %tky and %pid mean?",
    "RAP-11": "Early numbering versus late numbering?",
    "RAP-20": "Create or an action exists in the BO but is missing in the service. What do you check?",
    "ADV-04": "Instance static and factory actions?",
    "ADV-08": "State messages versus transition messages?",
    "ADV-09": "Service definition versus binding and UI versus Web API?",
    "ODATA-03": "What are the main query options?",
    "ODATA-09": "How do authentication authorization and CSRF differ?",
    "ODATA-10": "How do you design dates media and errors?",
    "CORE-01": "What is Clean Core in a practical ABAP answer?",
    "CORE-02": "What are Clean Core levels A B C and D?",
    "CORE-09": "How do public private and on-premise editions change the answer?",
    "CORE-10": "How do you choose key-user on-stack and side-by-side extensibility?",
    "CORE-12": "What are release contracts C0 C1 and C2?",
    "BTP-02": "How do global accounts subaccounts entitlements and spaces relate?",
    "BTP-03": "What is the difference between IaaS PaaS and SaaS?",
    "BTP-04": "What are a service instance binding and service key?",
    "BTP-05": "What do containers buildpacks droplets and routes do?"
}


def anki_front(question):
    prompt = LEGACY_ANKI_PROMPTS.get(question['id'], question['question'])
    return question['id'] + ' | ' + prompt
