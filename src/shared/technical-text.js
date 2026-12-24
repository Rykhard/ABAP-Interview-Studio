// Text-only input, shared by both languages and the interviewer. Use literal phrases
// for prose-like statements so ordinary words such as "select" stay unstyled.
const technicalText = (() => {
  const phrases = list => list.trim().split(/[|\n]/).map(s => s.trim()).filter(Boolean)
    .sort((a,b) => b.length - a.length)
    .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');

  const syntax = phrases(`
    READ ENTITIES|READ ENTITY|RAISE ENTITY EVENT|MODIFY ENTITIES|MODIFY ENTITY|COMMIT ENTITIES|ROLLBACK ENTITIES
    GET PERMISSIONS|IN LOCAL MODE|CREATE BY ASSOCIATION|COMMIT WORK AND WAIT|COMMIT WORK|ROLLBACK WORK
    PRIVATE|PUBLIC|PROTECTED|AUTHORITY-CHECK|WITH PRIVILEGED ACCESS|SET HANDLER|RAISE EVENT|RAISE EXCEPTION|RISK LEVEL HARMLESS
    READ TABLE|LOOP AT|DESCRIBE TABLE|COMPARING|GROUP BY|SORT BY|BINARY SEARCH|ASSIGNING|FIELD-SYMBOLS|FIELD-SYMBOL
    DELETE ADJACENT DUPLICATES|WITH EMPTY KEY|WITH UNIQUE KEY|WITH TABLE KEY|USING KEY
    STANDARD TABLE|SORTED TABLE|HASHED TABLE|STANDARD|SORTED|HASHED|IS NOT INITIAL|IS INITIAL|IS BOUND|IS ASSIGNED|IS SUPPLIED
    SELECT SINGLE|SELECT DISTINCT|FOR ALL ENTRIES|UP TO 1 ROWS|PACKAGE SIZE|ORDER BY|PARTITION BY
    LEFT OUTER JOIN|LEFT JOIN|RIGHT OUTER JOIN|INNER JOIN|CROSS JOIN|IS NOT NULL|IS NULL|NOT EXISTS
    SELECT|DISTINCT|INTO TABLE|INTO CORRESPONDING FIELDS OF TABLE|INTO|FIELDS|WHERE|HAVING|JOIN|GROUPING|EXISTS|COALESCE|NULL|SUM|AVG|MIN|MAX|COUNT|RANK|OVER
    TYPE REF TO|MOVE-CORRESPONDING|CORRESPONDING|CLASS-DATA|CLASS-METHODS|READ-ONLY|DEFINITION DEFERRED
    FILTER|REDUCE|BASE|COND|SWITCH|EXACT|FINAL|CONV|VALUE|NEW|REF|CLEAR|FREE|OPTIONAL|DEFAULT IGNORE|DEFAULT FAIL|DEFAULT|PREVIOUS
    TRY|CATCH|CLEANUP|RAISING|REDEFINITION|ABSTRACT|CONSTRUCTOR|CHANGING|RETURNING|IMPORTING|EXPORTING
    use side effects|on modify|on save|ADJUST_NUMBERS|FINALIZE|SAVE|PREPARE|AUGMENTING|ACTIVATE|DISCARD|MAPPED|REPORTED|FAILED|RESULT|LINK|DUMMY
    STARTING NEW TASK|IN UPDATE TASK|IN BACKGROUND TASK|SET UPDATE TASK LOCAL|CALL FUNCTION|WAIT
    END-ENHANCEMENT-SECTION|FILTERS|SPOTS|CALL CUSTOMER-FUNCTION|ENHANCEMENT-POINT|ENHANCEMENT-SECTION|GET BADI|CALL BADI|RETURN|PERFORM|USEREXIT
    PBO|PAI|STATICS|STATIC|ENDMETHOD|PRE-EXIT|POST-EXIT|OVERWRITE-EXIT|IF_BADI_CONTEXT|BADI_SORTER|GET_PAGE_SIZE|PAGE_SIZE_UNLIMITED|not_found
    SPDD|SPAU|SMOD|CMOD|STAD|SAT|SQLM|SWLT|SEGW|SUIM|PFCG|STAUTHTRACE|WE02|WE05|WE19|BD87|SFP
    BUKRS|WERKS|ACTVT|MATDOC|ACDOCA|TADIR|MARA|VBAK|MV45AFZZ|MGA00001|ETag|ETags|If-Match|If-None-Match
    GET|POST|PUT|PATCH|DELETE|UPDATE|INSERT|ENQUEUE|DEQUEUE|OPTIONS|HEAD|Content-Type|X-CSRF-Token|Retry-After|Location header
    manifest.json|Component.js|JSONModel|ODataModel|OneTime|OneWay|TwoWay|submitBatch|hasPendingChanges
    additionalBinding|valueHelpDefinition|requestAtLeast|invocationGrouping|InvocationGrouping|SortOrder
    extensionAPI|onInit|onExit|onBeforeRendering|onAfterRendering|onAfterBinding|loadFragment|navTo
    attachPatternMatched|bindElement|bindList|bindContext|requestContexts|requestObject|getProperty
    getEventBus|binding.requestContexts|getOwnerComponent|subscribe|unsubscribe|localElement|model.read|dataAction|#FILTER|Manage Logos
    getResourceBundle|getText|createId|SubmitMode.API|createCompleted|isTransient|context.created|targetQualifier
    TextLast|TextFirst|TextOnly|TextSeparate|i18n|requestProperty|getMessageModel|waitFor|growingThreshold|parseValue|validateValue|formatValue
  `);
  const domain = phrases(`
    BDEF|VDM|ALV|ADS|ABAP Cloud|ABAP SQL|ABAP Unit|ABAP OO|ABAP Dictionary|ABAP Shared Objects|ABAP Test Cockpit
    SAP HANA|SAP BTP|SAP Gateway|SAP Fiori elements|Fiori elements|SAP Fiori launchpad|SAP Fiori|Fiori
    SAPUI5|OpenUI5|List Report|Object Page|SAP Integration Suite|Cloud Integration|ProcessDirect
    Clean Core|S/4HANA|SAP LUW|LUW|DDIC|CDS view entity|CDS view entities|CDS|DCL|AMDP|EML|RAP
    BAdI|BAdIs|user exits|user exit|customer exits|customer exit|User exit|Customer exit|enhancement spot
    explicit enhancement|implicit enhancement|явное расширение|неявное расширение|Enhancement Framework
    RICEFW|Flexible Workflow|SAP Build Process Automation|SAPscript|Smart Forms|Adobe Forms|Adobe form
    OData V2|OData V4|OData|CSRF|CORS|HTTP|REST|SOAP|BAPI|BAPIs|RFC|tRFC|sRFC|aRFC|qRFC|bgRFC|bgPF
    IDoc|IDocs|iFlow|iFlows|AIF|JMS|ATC|ADT|RTTI|RTTC|BOPF|QUnit|OPA5|PlanViz|SQL Analyzer
    field symbol|field symbols|data reference|business key|request ID|business event|business events|work area|internal table|internal tables|secondary key
    рабочая область|поле-символ|внутренняя таблица|внутренние таблицы|вторичный ключ|ссылка на данные
    save sequence|transactional buffer|idempotent API|multitenancy|response time|service availability|draft table|late numbering|early numbering|feature control|side effects
    последовательность сохранения|транзакционный буфер|поздняя нумерация|ранняя нумерация
    Singleton|Factory Method|Abstract Factory|Facade|Strategy|Decorator|Observer|Adapter|Dependency Injection
    SOLID|Mock Object|MCP|SDD|RTO|RPO|SLA|OAuth 2.0|OAuth|JWT|SAML|IAM
    MVC|XML|JSON|PDF|ALE|BDC|ABAP method|ABAP interface|ABAP failure|database locks|enqueue locks|timestamps
    package interfaces|software components|transport request|abapGit|API state|released API|released APIs
    Level A|Level B|Level C|Level D|release contracts|C0|C1|C2|C3|C4|API|APIs|BTP|SAP GUI|Public Edition
    SAP Cloud Connector|Cloud Connector|Cloud Foundry|IaaS|PaaS|SaaS|subaccounts|service instance|service key
    key-user extensibility|side-by-side|on-stack|multitenant|deprecated|Deprecated|Decommissioned
    augmentation|additional save|determination|determinations|validation|draft|Submit|action|state messages
    transition messages|association|associations|cardinality|projection|virtual element|custom entity
    provider contract|query provider|value help|analytical query|normalization|denormalization
    function module|function exit|screen exit|menu exit|workflow|Workflow|work item|rollback|data conversion
    idempotency|idempotent|parallel workers|event-driven integration|Message Mapping|outbox|ADR|cutover
    Strategies|polymorphic|friendship|public contract|preconditions|rounding|dependency|production defect
    transactional outbox|duplicate events|production data|custom API|technical identity|data selection|retry policy
    acceptance test|migration plan|test evidence|access control|custom query|query-provider|base BO|transport|retry|retries
    внутренней таблицы|внутренних таблиц|описание типов|транспорта|блокировок|идемпотентности|округление|полномочия
    тестовые данные|продуктивных данных|изменение контракта|права доступа|аутентификация
    encapsulation|abstraction|polymorphism|inheritance|composition|dependency injection|dependency inversion
    Factory|Decorators|Command|Chain of Responsibility|abstract superclass|unit test|object reference
    agent skill|code review|acceptance criteria|pull request|refactoring|observability|traces|prompt
    интерфейс ABAP|интерфейсе ABAP|интерфейс|метод ABAP|блокировки|метки времени|компоненты ПО
    отмечен устаревшим|устаревшим|уровень A|уровень B|уровень C|уровень D|уровня C|уровня D
    учётная запись|субаккаунт|экземпляр сервиса|ключ сервиса|расширяемость|мультитенантность
    черновик|черновика|черновике|проверка полномочий|сообщения о состоянии|сообщения операции
    ассоциация|ассоциацию|кардинальность|проекция|проекции|проекцию|виртуальный элемент|виртуальному полю
    справка по значениям|справке по значениям|аналитический запрос|нормализация|денормализация
    функциональный модуль|правила доступа|пересчёт|идемпотентность|время ответа|времени ответа|бизнес-ключ|бизнес-ключу|конвертация данных|конверсию данных|откат|задачи|контейнер
    инкапсуляция|инкапсуляцию|абстракция|абстракцию|полиморфизм|наследование|наследования|композиция
    внедрение зависимостей|инверсия зависимостей|дружба классов|суперкласс|ссылка на объект|модульный тест
    навык агента|ревью|рефакторинг|критерии приёмки|метрики|трассировки|ИИ|форма Adobe|форме Adobe
  `);
  const identifiers = String.raw`(?:\$\$[A-Za-z_]\w*|[@$%#][A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*|(?:UI|Common|Core|Capabilities|sap|Edm)(?:\.[A-Za-z_]\w*)+(?:\/\w+)?|(?:sy|SY)-[A-Za-z]+|(?:SE|SM|ST|SU|SW|SLG|VA)\d{1,3}[A-Z]?|(?:[A-Z][A-Z0-9]*_)+[A-Z0-9_]+(?:=>[A-Z0-9_]+)?|[a-z][a-z0-9]*(?:_[a-z0-9]+)+(?:=>[a-z][a-z0-9_]*)?|<(?:ls_|lt_)?[a-z][a-z0-9_]*>|\/(?:IWFND|IWBEP)\/[A-Z0-9_]+)`;
  const edge = String.raw`[\p{L}\p{N}_]`;
  const terms = new RegExp(String.raw`(?<!${edge})(?:(${identifiers}|${syntax})|(${domain}))(?!${edge})`, 'gu');
  const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
  const escape = part => part.replace(/[&<>"']/g, char => entities[char]);

  return value => {
    const input=String(value??'');
    const hits=[...input.matchAll(terms)];
    if (!hits.length) return escape(input);
    // Keep prose calm. When a sentence contains code, let the code carry the emphasis.
    const concepts=new Set();
    const hasCode=hits.some(match=>match[1]);
    let output='',cursor=0;
    for (const match of hits) {
      const [token,code,concept]=match;
      if (!code && (hasCode || concepts.size>=2 || concepts.has(concept))) continue;
      if (concept) concepts.add(concept);
      output+=escape(input.slice(cursor,match.index));
      const safe=escape(token);
      output+=code?`<code class="term">${safe}</code>`:`<b class="concept">${safe}</b>`;
      cursor=match.index+token.length;
    }
    return output+escape(input.slice(cursor));
  };
})();
if(typeof module!=='undefined' && module.exports) module.exports=technicalText;
