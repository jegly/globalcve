/**
 * Turns bulletin titles into English. Agencies reuse a small set of phrases, so
 * a phrase list covers them without sending anything to a translation service.
 */
type Rule = [RegExp, string];

const GERMAN: Rule[] = [
  [/Mehrere Schwachstellen?/g, 'Multiple vulnerabilities'],
  [/Schwachstellen/g, 'Vulnerabilities'],
  [/Schwachstelle/g, 'Vulnerability'],
  [/ermöglich(t|en)/g, 'allow$1'],
  [/gefährde(t|n)/g, 'threaten$1'],
  [/allowt|threatent/g, 'allows'],
  [/allowen/g, 'allow'],
  [/nicht spezifizierten Angriff|unspezifischen Angriff/g, 'an unspecified attack'],
  [/(das )?Ausführen von beliebigem Programmcode/g, 'arbitrary code execution'],
  [/(die )?Ausführung von (beliebigem )?(Programmc|C)ode|Codeausführung/g, 'code execution'],
  [/mit den Rechten des Dienstes/g, 'with the privileges of the service'],
  [/mit Administratorrechten/g, 'with administrator privileges'],
  [/mit Benutzerrechten/g, 'with user privileges'],
  [/Erlangen von Administratorrechten/g, 'gaining administrator privileges'],
  [/Erlangen von Benutzerrechten/g, 'gaining user privileges'],
  [/(das )?Umgeh(en|ung) von Sicherheits(vor?kehrungen|maßnahmen)/g, 'security bypass'],
  [/Umgehen der Laufwerksverschlüsselung/g, 'drive encryption bypass'],
  [/(die )?Offenlegung von Informationen/g, 'information disclosure'],
  [/Manipulation und Offenlegung von Daten/g, 'data manipulation and disclosure'],
  [/(die )?Manipulation von Dateien/g, 'file manipulation'],
  [/(die )?Manipulation von Daten/g, 'data manipulation'],
  [/Darstellen falscher Informationen/g, 'display of false information'],
  [/(die )?Offenlegung/g, 'disclosure'],
  [/Privilegieneskalation/g, 'privilege escalation'],
  [/Speicherkorruption/g, 'memory corruption'],
  [/Denial[ -]of[ -]Service/g, 'denial of service'],
  [/Vertraulichkeit/g, 'confidentiality'],
  [/Integrität/g, 'integrity'],
  [/Verfügbarkeit/g, 'availability'],
  [/in E-Mail Programmen/g, 'in email programs'],
  [/ potenziell /g, ' potentially '],
  [/ und /g, ' and '],
  [/ oder /g, ' or '],
  [/ für /g, ' for '],
  [/Komponenten?/g, 'components'],
  [/Produkte/g, 'products'],
];

const FRENCH: Rule[] = [
  [/ \(\d{1,2}(er)? [a-zéû]+ \d{4}\)$/, ''],
  [/^Multiples vulnérabilités/, 'Multiple vulnerabilities'],
  [/^Vulnérabilités/, 'Vulnerabilities'],
  [/^Vulnérabilité/, 'Vulnerability'],
  [/ dans le noyau Linux (?:de |d['’])(.+)$/, ' in the $1 Linux kernel'],
  [/ dans le noyau Linux/, ' in the Linux kernel'],
  [/ dans les produits (.+)$/, ' in $1 products'],
  [/ dans (?:les? |la |l['’])?/, ' in '],
  [/ et /g, ' and '],
];

const DUTCH: Rule[] = [
  [/^NCSC-\d{4}-\d+ (?:\[[^\]]*\]\s*)*/, ''],
  [/^Kwetsbaarheden (?:verholpen|gevonden|ontdekt) in/, 'Vulnerabilities fixed in'],
  [/^Kwetsbaarheid (?:verholpen|gevonden|ontdekt) in/, 'Vulnerability fixed in'],
  [/^Kwetsbaarheden/, 'Vulnerabilities'],
  [/^Kwetsbaarheid/, 'Vulnerability'],
  [/ diverse (.+) producten/, ' various $1 products'],
  [/ producten/g, ' products'],
  [/ en /g, ' and '],
  [/ van /g, ' from '],
  [/ voor /g, ' for '],
];

const ITALIAN: Rule[] = [
  [/^Aggiornamenti (?:di sicurezza )?(?:mensili )?(?:per )?(?:i |il |la )?(?:prodotti )?(.+)$/, 'Security updates for $1'],
  [/[Aa]ggiornament[io] di sicurezza/, 'security updates'],
  [/^(?:Risolt[ei]|Sanat[ei]) (?:gravi |alcune |diverse )?vulnerabilità/, 'Vulnerabilities fixed'],
  [/^(?:Risolta|Sanata) (?:grave |una )?vulnerabilità/, 'Vulnerability fixed'],
  [/^Rilevate (?:gravi |nuove )?vulnerabilità/, 'Vulnerabilities found'],
  [/^Rilevata (?:grave |nuova )?vulnerabilità/, 'Vulnerability found'],
  [/rilevate vulnerabilità critiche/, 'critical vulnerabilities found'],
  [/rilevata vulnerabilità critica/, 'critical vulnerability found'],
  [/rilevate (?:nuove )?vulnerabilità/, 'vulnerabilities found'],
  [/rilevata (?:nuova )?vulnerabilità/, 'vulnerability found'],
  [/(?:rilevato|osservato) (?:lo )?sfruttamento (?:attivo|in rete)(?: della| delle| di)?/, 'active exploitation of'],
  [/disponibil[ei] (?:un )?PoC/, 'proof of concept available'],
  [/pubblicat[oi] (?:un )?PoC/, 'proof of concept published'],
  [/per lo sfruttamento/, 'for exploiting'],
  [/ (\d+) vulnerabilità/, ' $1 vulnerabilities'],
  [/ di vulnerabilità/, ' of vulnerabilities'],
  [/^Vulnerabilità/, 'Vulnerabilities'],
  [/ (?:in|nei|nel|di) prodotti (.+)$/, ' in $1 products'],
  [/ nei prodotti (.+)$/, ' in $1 products'],
  [/ nei chipset (.+)$/, ' in $1 chipsets'],
  [/ (?:nel|nella|nei|nelle|negli) /g, ' in '],
  [/ (?:della|dello|delle|del|dei|di) /g, ' '],
  [/ per (?:le |la |il |i )?/g, ' for '],
  [/ e /g, ' and '],
];

const SWEDISH: Rule[] = [
  [/^BM\d{2}-\d+ /, ''],
  [/veckobrev v\.(\d+)/, 'weekly newsletter, week $1'],
  [/^Allvarliga sårbarheter/, 'Serious vulnerabilities'],
  [/^Allvarlig sårbarhet/, 'Serious vulnerability'],
  [/^Kritiska sårbarheter/, 'Critical vulnerabilities'],
  [/^Kritisk sårbarhet/, 'Critical vulnerability'],
  [/^Sårbarheter/, 'Vulnerabilities'],
  [/^Sårbarhet/, 'Vulnerability'],
  [/^Vägledning för att hantera aktuella sårbarheter/, 'Guidance on handling current vulnerabilities'],
  [/^Säkerställ beredskap för cyberhot inför jul- och nyårshelgerna/, 'Be ready for cyber threats over Christmas and New Year'],
  [/ i Ciscos VPN-webbserver/, " in Cisco's VPN web server"],
  [/-produkter/g, ' products'],
  [/ i /g, ' in '],
  [/ och /g, ' and '],
];

/** CNVD titles are a product name followed by a weakness, ending in 漏洞 (vulnerability). */
const CHINESE_WEAKNESSES: Record<string, string> = {
  '跨站请求伪造': 'cross-site request forgery', '跨站脚本': 'cross-site scripting', '服务端请求伪造': 'server-side request forgery',
  '服务器端请求伪造': 'server-side request forgery', '操作系统命令注入': 'OS command injection', 'OS命令注入': 'OS command injection',
  '命令注入': 'command injection', '命令执行': 'command execution', '远程代码执行': 'remote code execution', '代码执行': 'code execution',
  '代码注入': 'code injection', 'SQL注入': 'SQL injection', '模板注入': 'template injection', '参数注入': 'argument injection',
  '注入': 'injection', '栈缓冲区溢出': 'stack buffer overflow', '堆栈缓冲区溢出': 'stack buffer overflow',
  '堆缓冲区溢出': 'heap buffer overflow', '缓冲区溢出': 'buffer overflow', '缓冲区错误': 'buffer error', '堆溢出': 'heap overflow',
  '栈溢出': 'stack overflow', '整数溢出': 'integer overflow', '整数下溢': 'integer underflow', '内存破坏': 'memory corruption',
  '内存损坏': 'memory corruption', '内存错误引用': 'use after free', '堆释放后使用': 'heap use after free', '释放后使用': 'use after free',
  '释放后重用': 'use after free', '双重释放': 'double free', '内存泄漏': 'memory leak', '内存泄露': 'memory leak',
  '越界写入': 'out-of-bounds write', '越界写': 'out-of-bounds write', '越界读取': 'out-of-bounds read', '越界读': 'out-of-bounds read',
  '越界访问': 'out-of-bounds access', '空指针解引用': 'null pointer dereference', '空指针取消引用': 'null pointer dereference',
  '类型混淆': 'type confusion', '未初始化': 'uninitialized memory', '竞争条件': 'race condition', '格式化字符串错误': 'format string',
  '格式化字符串': 'format string', '数字错误': 'numeric error', '逻辑错误': 'logic error', '逻辑缺陷': 'logic flaw',
  '资源管理错误': 'resource management', '资源消耗': 'resource exhaustion', '拒绝服务': 'denial of service',
  '敏感信息泄露': 'sensitive information disclosure', '日志信息泄露': 'log information disclosure', '信息泄露': 'information disclosure',
  '信息泄漏': 'information disclosure', '路径遍历': 'path traversal', '目录遍历': 'directory traversal', '任意文件上传': 'arbitrary file upload',
  '文件上传': 'file upload', '任意文件读取': 'arbitrary file read', '任意文件删除': 'arbitrary file deletion', '任意文件写入': 'arbitrary file write',
  '文件包含': 'file inclusion', '后置链接': 'link following', '身份验证绕过': 'authentication bypass', '认证绕过': 'authentication bypass',
  '身份验证不当': 'improper authentication', '身份验证': 'authentication', '授权绕过': 'authorization bypass', '授权不当': 'improper authorization',
  '授权问题': 'authorization', '缺少授权': 'missing authorization', '未授权访问': 'unauthorized access', '越权访问': 'unauthorized access',
  '访问控制不当': 'improper access control', '访问控制错误': 'access control', '访问控制': 'access control', '权限提升': 'privilege escalation',
  '权限管理不当': 'improper privilege management', '权限控制': 'privilege control', '权限许可和访问控制问题': 'permissions and access control',
  '安全绕过': 'security bypass', '安全功能绕过': 'security feature bypass', '安全特征问题': 'security feature', '输入验证不当': 'improper input validation',
  '输入验证错误': 'input validation', '输出处理不当': 'improper output handling', '异常处理不当': 'improper exception handling',
  '反序列化': 'deserialization', '外部实体': 'XML external entity', '开放重定向': 'open redirect', '点击劫持': 'clickjacking',
  '中间人攻击': 'machine-in-the-middle', '硬编码加密密钥': 'hard-coded encryption key', '硬编码凭证': 'hard-coded credentials',
  '硬编码': 'hard-coded secret', '弱口令': 'weak password', '默认口令': 'default password', '加密问题': 'cryptographic', '信任管理问题': 'trust management',
  '证书验证不当': 'improper certificate validation', '代码问题': 'code', '配置错误': 'misconfiguration', '欺骗': 'spoofing',
  '原型污染': 'prototype pollution', '会话固定': 'session fixation', '未明': 'unspecified',
  '执行代码': 'code execution', '授权缺失': 'missing authorization', '身份验证缺失': 'missing authentication', '响应走私': 'response smuggling',
  '资源消耗不受控制': 'resource exhaustion', '不受控递归': 'uncontrolled recursion', '浮点异常': 'floating point exception',
  '缓冲区过度读取': 'buffer over-read', '未初始化资源': 'uninitialized resource', '会话过期不足': 'insufficient session expiration',
  '权限问题': 'permissions', '访问控制问题': 'access control', '填充预言机': 'padding oracle', '数据管理不当': 'improper data management',
};
const WEAKNESSES = Object.entries(CHINESE_WEAKNESSES).sort(([a], [b]) => b.length - a.length);

function chinese(title: string): string {
  const name = title.replace(/[（(]CNVD-[\d-]+[）)]$/, '').replace(/漏洞$/, '');
  const weakness = WEAKNESSES.find(([term]) => name.endsWith(term));
  const product = (weakness ? name.slice(0, -weakness[0].length) : name)
    .replace(/(?:中)?存在(?:多个)?$/, '')
    // Keep the readable part of the product name. The original title is still one click away.
    .replace(/[\p{Script=Han}（）、，]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${product} ${weakness?.[1] ?? ''} vulnerability`.replace(/\s+/g, ' ').trim();
}

const RULES: Record<string, Rule[]> = { de: GERMAN, fr: FRENCH, nl: DUTCH, it: ITALIAN, sv: SWEDISH };

/** Words that show a title was only partly understood. */
const LEFTOVERS: Record<string, RegExp> = {
  de: /[äöüß]| (von|der|die|das|mit|und|des) |schwachstelle/i,
  fr: /[éèàçê]| (dans|les|la|des|du|de) /i,
  nl: /kwetsbaar| (en|van|voor|het|een) /i,
  it: /[àèìù]| (gli|del|della|dei|alla|sfruttamento|rilevat[oaie]) |’/i,
  sv: /[åäö]| (och|att|med) /i,
};

/** Returns null when the title doesn't fit the known phrases, so the original can be shown instead. */
export function toEnglish(title: string, language: string): string | null {
  if (language === 'zh') return chinese(title);
  const text = (RULES[language] ?? []).reduce((t, [from, to]) => t.replace(from, to), title).replace(/\s+/g, ' ').trim();
  return LEFTOVERS[language]?.test(text) ? null : text.charAt(0).toUpperCase() + text.slice(1);
}
