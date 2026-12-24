"""User-facing topic tree, independent of source-document and difficulty boundaries."""
from collections import Counter


def topic_catalog(modules):
    def section(key, title, ids):
        return dict(id=key, title=title, questionIds=ids.split())
    def topic(key, title, icon, description, sections):
        return dict(id=key, title=title, icon=icon, description=description, sections=sections)
    def numbered(prefix, count):
        return ' '.join(f'{prefix}-{n:02}' for n in range(1, count + 1))
    result = [
        topic('cloud', 'ABAP Cloud', 'cloud', 'Language versions, released APIs, components and identity', [
            section('cloud-placement', 'Placement & business boundaries', 'CLOUD-01 CLOUD-02 CLOUD-07 CLOUD-09 CLOUD-12 CLOUD-14'),
            section('cloud-apis', 'API selection & contracts', 'CLOUD-03 CLOUD-05 CLOUD-10 CLOUD-11 CLOUD-13 CLOUD-17'),
            section('cloud-lifecycle', 'Components & lifecycle', 'CLOUD-04 CLOUD-06 CLOUD-15 CLOUD-18'),
            section('cloud-isolation', 'Isolation & identity', 'CLOUD-08 CLOUD-16')]),
        topic('rap', 'RAP business objects', 'rap', 'Behavior, EML, drafts and the save sequence', [
            section('rap-model', 'Model, implementation & exposure', 'RAP-01 RAP-02 RAP-14 ADV-09 ADV-10 ADV-12 SRAP-01 SRAP-16 SRAP-22 RAP-18 RAP-19 RAP-20'),
            section('rap-transactions', 'Transactions & save ownership', 'RAP-03 RAP-04 RAP-05 RAP-15 RAP-17 SRAP-02 SRAP-03 SRAP-04 SRAP-15 SRAP-17 SRAP-20'),
            section('rap-eml', 'EML, responses & numbering', 'RAP-07 RAP-08 RAP-10 RAP-11 SRAP-05 SRAP-06 SRAP-07 SRAP-08 RAP-21 RAP-22'),
            section('rap-behavior', 'Rules, actions & augmentation', 'RAP-06 RAP-13 RAP-16 ADV-04 ADV-05 ADV-06 ADV-14 ADV-15 SRAP-11 SRAP-13 SRAP-14 SRAP-19 RAP-24'),
            section('rap-state', 'Draft, concurrency & access', 'RAP-09 RAP-12 ADV-01 ADV-02 ADV-03 ADV-13 SRAP-09 SRAP-10 SRAP-12 SRAP-23 RAP-23'),
            section('rap-feedback', 'Messages, side effects & events', 'ADV-07 ADV-08 ADV-11 SRAP-18 SRAP-21 SRAP-24')]),
        topic('clean-core', 'Clean Core & extensibility', 'core', 'Extension options, API contracts and upgrade risks', [
            section('core-levels', 'Levels & ATC interpretation', 'CORE-01 CORE-02 CORE-03 CORE-04 CORE-05 CORE-06 CORE-07 CORE-14 CORE-17 GOV-01 GOV-16 GOV-18'),
            section('core-contracts', 'Released APIs & dependency chains', 'CORE-08 CORE-12 CORE-13 GOV-02 GOV-03 GOV-09 GOV-10'),
            section('core-choices', 'Extension choices & API gaps', 'CORE-09 CORE-10 CORE-11 CORE-15 GOV-05 GOV-07 GOV-08 GOV-14'),
            section('core-exceptions', 'Exceptions & delivery governance', 'CORE-16 GOV-04 GOV-11 GOV-12 GOV-15'),
            section('core-modernization', 'Modernization & upgrade planning', 'CORE-18 GOV-06 GOV-13 GOV-17')]),
        topic('cds', 'CDS data models', 'cds', 'View entities, associations, DCL and analytics', [
            section('cds-model', 'Entities, keys & relationships', 'CDS-01 CDS-02 CDS-03 CDS-04 CDS-05 CDS-11 MODEL-06 MODEL-10'),
            section('cds-projections', 'Projections, annotations & evolution', 'CDS-08 CDS-12 MODEL-08 MODEL-17'),
            section('cds-security', 'DCL & authorization boundaries', 'CDS-07 MODEL-01 MODEL-02 MODEL-11 MODEL-12 MODEL-13 MODEL-14 MODEL-15 MODEL-16'),
            section('cds-query', 'Custom queries & virtual elements', 'CDS-06 CDS-09 MODEL-03 MODEL-04 MODEL-05 MODEL-09'),
            section('cds-analytics', 'Analytics, amounts & aggregation', 'CDS-10 MODEL-07 MODEL-18')]),
        topic('fiori', 'SAP Fiori & Fiori elements', 'fiori', 'Launchpad, Fiori elements, annotations and application behavior', [
            section('fiori-pages', 'Fiori elements & CDS annotations', 'FIORI-01 FIORI-02 FIORI-03 FIORI-11 FIORI-13 FIORI-16'),
            section('fiori-launchpad', 'Launchpad, intents & personalization', 'FIORI-04 FIORI-05 FIORI-12'),
            section('fiori-layout', 'Page layout, texts & status', 'FIORI-27 FIORI-28 FIORI-29 FIORI-30'),
            section('fiori-behavior', 'Value help, actions & field control', 'FIORI-06 FIORI-07 FIORI-14 FIORI-15 FIORI-31')]),
        topic('ui5', 'SAPUI5', 'ui5', 'Views, controllers, data binding, OData V4 and tests', [
            section('fiori-ui5', 'Models, bindings & filters', 'FIORI-08 FIORI-09 FIORI-20 FIORI-21 FIORI-22 FIORI-33'),
            section('fiori-lifecycle', 'Controllers, navigation & fragments', 'FIORI-17 FIORI-18 FIORI-19 FIORI-32 FIORI-34'),
            section('fiori-odata', 'OData V4, saving & messages', 'FIORI-23 FIORI-10 FIORI-24 FIORI-35 FIORI-36'),
            section('fiori-testing', 'UI performance & tests', 'FIORI-25 FIORI-26')]),
        topic('abap', 'ABAP, OO & patterns', 'abap', 'DDIC, internal tables, ABAP OO, design patterns and BOPF', [
            section('abap-language', 'Language & values', 'ABAP-04 ABAP-05 ABAP-06 ABAP-07 ABAP-08 ABAP-09 ABAP-10 ABAP-12 ABAP-13 ABAP-14 BASE-01 BASE-02 BASE-04 BASE-05 BASE-06 BASE-07 BASE-12 BASE-13 BASE-14 DEVCORE-02'),
            section('abap-tables', 'Tables & expressions', 'ABAP-01 ABAP-02 ABAP-03 ABAP-11 BASE-03 BASE-08 BASE-09 BASE-10 BASE-11 BASE-15 BASE-16'),
            section('abap-oo', 'OO contracts', 'OO-01 OO-02 OO-03 OO-04 OO-05 OO-06 OO-07 OO-08 OO-13 OO-14 OO-17 '+numbered('OODEEP',12)),
            section('abap-patterns', 'Patterns', 'OO-09 OO-10 OO-11 OO-12 OO-15 OO-16 '+numbered('PAT',12)),
            section('abap-bopf', 'BOPF business objects', 'BOPF-01 BOPF-02')]),
        topic('sql', 'ABAP SQL & performance', 'performance', 'ABAP SQL, AMDP, ST05, PlanViz and SQL Analyzer', [
            section('sql-queries', 'Selection, joins & result semantics', 'SQL-02 SQL-03 SQL-04 SQL-05 SQL-06 SQL-07 SQL-08 SQL-16 DEVCORE-03'),
            section('sql-performance', 'Measurement, buffering & data design', 'SQL-09 SQL-10 SQL-11 SQL-12 SQL-13 SQL-17'),
            section('sql-pushdown', 'CDS, AMDP & pushdown', 'SQL-01 SQL-14 SQL-15 SQLX-01 SQLX-02'),
            section('sql-plans', 'PlanViz and SQL Analyzer', 'HANA-01 HANA-02')]),
        topic('integration', 'SAP interfaces & BTP', 'integration', 'HTTP, REST, RFC, BAPI, IDoc, AIF and Cloud Foundry', [
            section('integration-http', 'HTTP, REST & formats', numbered('HTTP',14)),
            section('integration-rfc', 'RFC, BAPI & jobs', numbered('RFC',12)),
            section('integration-idoc', 'IDoc & AIF', numbered('INTF',12)),
            section('integration-btp', 'BTP services & connectivity', numbered('BTP',10))]),
        topic('quality', 'ABAP Unit & ATC', 'quality', 'Test doubles, custom checks, transports and diagnostics', [
            section('quality-tests', 'Test design & doubles', 'TEST-01 TEST-02 TEST-03 TEST-04 TEST-10 OPS-01 OPS-02 OPS-03 OPS-04 OPS-15 OPS-18 DEVCORE-04'),
            section('quality-boundaries', 'Access and concurrency tests', 'TEST-06 TEST-07 OPS-05 DEVCORE-01'),
            section('quality-operations', 'Diagnosis, performance & recovery', 'TEST-09 OPS-06 OPS-07 OPS-08 OPS-11 OPS-12 OPS-13 OPS-17 DEVCORE-05'),
            section('quality-delivery', 'Delivery, compatibility & release evidence', 'TEST-05 TEST-08 OPS-09 OPS-10 OPS-14 OPS-16 DELIV-01'),
            section('quality-atc', 'ATC variants and custom checks', 'ATC-01 ATC-02')]),
        topic('extensions', 'Enhancements, BAdIs & workflow', 'extension', 'User exits, source enhancements, BAdIs, approvals and RICEFW', [
            section('extensions-hooks', 'User exits & customer exits', 'ENH-01 RICEFW-03 ENH-02 ENH-03 ENH-04 ENH-15 ENH-16'),
            section('extensions-source', 'Explicit & implicit enhancements', 'RICEFW-04 ENH-10 ENH-11 ENH-22 ENH-23 ENH-24'),
            section('extensions-badi', 'BAdIs, filters & implementations', 'ENH-05 ENH-06 ENH-07 ENH-08 ENH-09'),
            section('extensions-runtime', 'BAdI instances & call order', 'ENH-17 ENH-18 ENH-19 ENH-20'),
            section('extensions-upgrade', 'Transactions, upgrades & cloud', 'ENH-12 ENH-13 ENH-14 ENH-21'),
            section('extensions-workflow', 'Workflow & approvals', 'RICEFW-09 RICEFW-10 RICEFW-11 RICEFW-12 RICEFW-13 RICEFW-14'),
            section('extensions-scope', 'RICEFW, interfaces & migration', 'RICEFW-01 RICEFW-02 RICEFW-05 RICEFW-06 RICEFW-07 RICEFW-08 RICEFW-15')]),
        topic('odata', 'OData & SAP Gateway', 'odata', 'V2 and V4, request options, changesets and service contracts', [
            section('integration-odata', 'V2, V4 and protocol selection', 'ODATA-01 ODATA-13 ODATA-02 ODATA-03 ODATA-04'),
            section('odata-operations', 'Actions, version checks and batches', 'ODATA-05 ODATA-06 ODATA-07 ODATA-09'),
            section('odata-service', 'Gateway, errors and API evolution', 'ODATA-08 ODATA-10 ODATA-11 ODATA-12')]),
        topic('forms', 'Adobe Forms', 'forms', 'Data binding, ADS, print templates and output control', [
            section('forms-model', 'Interface, context and binding', 'FORM-01 FORM-02 FORM-03'),
            section('forms-runtime', 'Classic ABAP, ADS and PDF', 'FORM-04 FORM-05 FORM-06'),
            section('forms-output', 'Templates and output in S/4HANA', 'FORM-07 FORM-08 FORM-09 FORM-10')]),
        topic('cpi', 'SAP Integration Suite', 'cpi', 'Cloud Integration (CPI), iFlows, ProcessDirect, Groovy and monitoring', [
            section('cpi-iflow', 'Integration flows and adapters', 'CPI-01 CPI-02 CPI-03'),
            section('cpi-mapping', 'Mapping, messages and Groovy', 'CPI-04 CPI-05 CPI-06'),
            section('cpi-delivery', 'ProcessDirect, JMS and delivery guarantees', 'CPI-07 CPI-08 CPI-09 CPI-10')]),
        topic('iam', 'Security & IAM', 'iam', 'Roles, authorization objects, catalogs and app variants', [
            section('iam-roles', 'Business roles and application access', 'IAM-01 IAM-02 IAM-03'),
            section('iam-objects', 'Objects, fields and tracing', 'IAM-04 IAM-05 IAM-06'),
            section('iam-apps', 'IAM apps and effective permissions', 'IAM-07 IAM-08 IAM-09 IAM-10')]),
        topic('ai', 'AI tools for ABAP', 'ai', 'Reusable skills, prompts, MCP and verification in SAP', [
            section('ai-context', 'Prompts, skills and context', 'AI-01 AI-02 AI-03'),
            section('ai-mcp', 'MCP tools and data access', 'AI-04 AI-05 AI-06'),
            section('ai-review', 'Implementation, testing and review', 'AI-07 AI-08 AI-09 AI-10')]),
        topic('delivery', 'Technical leadership & delivery', 'delivery', 'Design documents, planning, reviews and cross-team releases', [
            section('delivery-design', 'SDD, acceptance and estimates', 'LEAD-01 LEAD-02 LEAD-03'),
            section('delivery-review', 'Code review and mentoring', 'LEAD-04 LEAD-05 LEAD-06'),
            section('delivery-decisions', 'Decisions, dependencies and handover', 'LEAD-07 LEAD-08 LEAD-09 LEAD-10')]),
        topic('architect', 'SAP solution architecture', 'architect', 'Design decisions, integration, S/4HANA migration and recovery', [
            section('architect-decisions', 'Design decisions and trade-offs', 'ARCH-01 ARCH-02 ARCH-03'),
            section('architect-data', 'Data ownership and integration', 'ARCH-04 ARCH-05 ARCH-06'),
            section('architect-reliability', 'Identity, resilience and monitoring', 'ARCH-07 ARCH-08 ARCH-09'),
            section('architect-change', 'Migration, cutover and recovery', 'ARCH-10 ARCH-11 ARCH-12')])]
    expected={q['id'] for m in modules for q in m['questions']}
    actual=Counter(ident for t in result for s in t['sections'] for ident in s['questionIds'])
    if set(actual)!=expected or any(n!=1 for n in actual.values()):
        raise ValueError('Topic tree must assign every canonical question exactly once')
    levels={q['id']:q['level'] for m in modules for q in m['questions']}
    for t in result:
        for s in t['sections']:
            s['questionIds'].sort(key=lambda ident:['Core','Advanced','Senior'].index(levels[ident]))
    return result
