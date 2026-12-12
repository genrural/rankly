<?php
/**
 * DEYSCOM — Tiempos online del Rally Comunidad de Madrid 2026 (fuente: carrerasonline.es).
 *
 * Lee el cronometraje oficial, lo guarda en caché 60 s (para no cargar su servidor) y lo
 * devuelve en JSON para la tabla del post blog-tiempos-online-rally-comunidad-de-madrid-2026.
 *
 *   GET ?v=tramos                         → lista de tramos
 *   GET ?v=tramo&id=F1275&clase=-1        → tiempos del tramo y acumulado tras él
 *   GET ?v=final&clase=-1                 → clasificación final (provisional mientras corre)
 *   GET ?v=abandonos                      → abandonos
 * Solo admite esta prueba y estos parámetros (lista blanca).
 */
declare(strict_types=1);
date_default_timezone_set('Europe/Madrid');
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: public, max-age=30');

const SRC = 'https://carrerasonline.es/';
const PRUEBA = 'RALLYE-CAM-COLMENAR-VIEJO_F262';
const COPA = 'F1247';
const TTL = 60;
const EQUIPO = 'DEYSCOM';
const TRAMOS = [
    'F1275' => ['TC01', 'El Vellón', 4.7, '09:29'], 'F1276' => ['TC02', 'El Atazar', 8.2, '10:06'],
    'F1277' => ['TC03', 'Torrelaguna', 4.6, '10:24'], 'F1278' => ['TC04', 'El Vellón', 4.7, '12:24'],
    'F1279' => ['TC05', 'El Atazar', 8.2, '13:01'], 'F1280' => ['TC06', 'Torrelaguna', 4.6, '13:19'],
    'F1281' => ['TC07', 'Canencia', 13.3, '16:29'], 'F1282' => ['TC08', 'La Cabrera', 5.4, '17:22'],
    'F1283' => ['TC09', 'Guadalix', 4.2, '17:53'], 'F1284' => ['TC10', 'Canencia', 13.3, '19:23'],
    'F1285' => ['TC11', 'La Cabrera', 5.4, '20:16'], 'F1286' => ['TC12', 'Guadalix', 4.2, '20:47'],
];
const CLASES = ['-1', '1', '2', '3', '4A', '4B', '4C', '5', '5A', '5B'];

function out(array $d, int $code = 200): void { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }

function cache_dir(): string {
    $sub = '/tiempos-' . preg_replace('/[^A-Za-z0-9_-]/', '', PRUEBA);
    foreach ([dirname(__DIR__, 2) . '/deyscom-datos' . $sub, __DIR__ . '/datos' . $sub, sys_get_temp_dir() . '/deyscom' . $sub] as $d) {
        if ((is_dir($d) || @mkdir($d, 0700, true)) && is_writable($d)) return $d;
    }
    return sys_get_temp_dir();
}

function http_get(string $url, string $jar): ?string {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_COOKIEJAR => $jar, CURLOPT_COOKIEFILE => $jar, CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_USERAGENT => 'DeyscomTiempos/1.0 (+https://deyscom.com)']);
    $r = curl_exec($ch);
    $ok = $r !== false && curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200;
    curl_close($ch);
    return $ok ? (string)$r : null;
}

/** Pide una sección de carrerasonline (abre la sesión de la prueba si hace falta). */
function fetch(string $path, array $q): ?string {
    $jar = cache_dir() . '/cookies.txt';
    $url = SRC . $path . '?' . http_build_query($q);
    $r = is_file($jar) ? http_get($url, $jar) : null;
    if ($r === null || strlen(trim($r)) < 50) {
        http_get(SRC . PRUEBA, $jar);
        $r = http_get($url, $jar);
    }
    return $r;
}

function clean(string $h): string {
    $t = html_entity_decode(strip_tags(preg_replace('#</?br\s*/?>#i', ' / ', $h)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    return trim(preg_replace('/\s+/u', ' ', str_replace("\xC2\xA0", ' ', $t)), " /");
}

function nice(string $s): string {   // «ESPAÑOL JOVE, ALEX» → «Español Jove, Alex»
    return mb_convert_case(mb_strtolower($s, 'UTF-8'), MB_CASE_TITLE, 'UTF-8');
}

function colkey(string $k): string { return preg_replace('/[^a-z#]/', '', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', $k) ?: $k)); }
function parts(string $v): array { return array_values(array_filter(array_map('trim', explode(' / ', $v)), 'strlen')); }

/** Convierte cada <table> de la respuesta en filas con nombre de columna. */
function tablas(string $html, array $ins): array {
    $res = [];
    preg_match_all('#<table.*?</table>#s', $html, $tbs);
    foreach ($tbs[0] as $tb) {
        preg_match_all('#<tr.*?</tr>#s', $tb, $trs);
        $titulo = ''; $cols = []; $filas = [];
        foreach ($trs[0] as $tr) {
            preg_match_all('#<t([dh])([^>]*)>(.*?)</t[dh]>#s', $tr, $c, PREG_SET_ORDER);
            $cells = array_map(fn($x) => clean($x[3]), $c);
            if (!$cells) continue;
            if (count($cells) === 1 && stripos($c[0][2], 'colspan') !== false) { $titulo = $cells[0]; continue; }
            if ($cells[0] === '#') { $cols = array_map('colkey', $cells); continue; }
            if (!preg_match('/^\d+º?$/u', $cells[0]) || !$cols) continue;
            $row = [];
            foreach ($cols as $i => $k) if ($k !== '') $row[$k] = $cells[$i] ?? '';
            $filas[] = fila($row, $ins);
        }
        if ($filas) $res[] = ['titulo' => $titulo, 'filas' => $filas];
    }
    return $res;
}

function fila(array $r, array $ins): array {
    $dorsal = $r['num'] ?? $r['n'] ?? '';
    $i = $ins[$dorsal] ?? null;
    $gc = $r['grupoclase'] ?? '';
    preg_match('/(\d+)º\s*CL0?(\w+)/u', $gc, $m);
    $t = parts($r['tiempo'] ?? ''); $d = parts($r['primeroanterior'] ?? '');
    $pil = $i ? $i['pilotos'] : nice(str_replace(' / ', ' · ', $r['equipo'] ?? ''));
    return ['pos' => (int)($r['#'] ?? 0), 'dorsal' => $dorsal, 'pilotos' => $pil,
        'escuderia' => $i['escuderia'] ?? '', 'coche' => $i['coche'] ?? nice($r['vehiculo'] ?? ''),
        'clase' => $m[2] ?? ($i['clase'] ?? ''), 'pos_clase' => isset($m[1]) ? (int)$m[1] : null,
        'tiempo' => $t[0] ?? '', 'penal' => $t[1] ?? '', 'dif_primero' => $d[0] ?? '', 'dif_anterior' => $d[1] ?? '',
        'deyscom' => $i ? $i['deyscom'] : stripos($r['equipo'] ?? '', EQUIPO) !== false];
}

/** Dorsal → escudería, pilotos, coche y clase (la lista de inscritos, en caché 10 min). */
function inscritos(): array {
    $f = cache_dir() . '/inscritos.json';
    if (is_file($f) && time() - filemtime($f) < 600) return json_decode((string)file_get_contents($f), true) ?: [];
    $h = fetch('inscritos.php', ['autorizados' => 0]);
    $l = [];
    if ($h !== null) {
        preg_match_all('#<tr.*?</tr>#s', $h, $trs);
        foreach ($trs[0] as $tr) {
            preg_match_all('#<t[dh][^>]*>(.*?)</t[dh]>#s', $tr, $c);
            $cells = array_map('clean', $c[1]);
            if (count($cells) < 6 || !preg_match('/^\d+$/', $cells[0])) continue;
            $p = parts($cells[2]);
            $l[$cells[0]] = ['escuderia' => $cells[1], 'pilotos' => implode(' · ', array_map('nice', $p)),
                'coche' => nice($cells[3]), 'clase' => $cells[5], 'deyscom' => stripos($cells[1], EQUIPO) !== false];
        }
        if ($l) file_put_contents($f, json_encode($l, JSON_UNESCAPED_UNICODE));
    }
    if (!$l && is_file($f)) $l = json_decode((string)file_get_contents($f), true) ?: [];
    return $l;
}

function tabla(array $ts, string $patron): array {
    foreach ($ts as $t) if (preg_match($patron, $t['titulo'])) return $t['filas'];
    return [];
}

function cached(string $key, callable $fn): array {
    $f = cache_dir() . '/' . preg_replace('/[^a-z0-9_-]/i', '_', $key) . '.json';
    if (is_file($f) && time() - filemtime($f) < TTL) return json_decode((string)file_get_contents($f), true) ?: [];
    $fp = fopen($f . '.lock', 'c');
    if ($fp && flock($fp, LOCK_EX)) {
        clearstatcache(true, $f);
        if (is_file($f) && time() - filemtime($f) < TTL) { flock($fp, LOCK_UN); return json_decode((string)file_get_contents($f), true) ?: []; }
        $d = $fn();
        if ($d !== null) file_put_contents($f, json_encode($d, JSON_UNESCAPED_UNICODE));
        flock($fp, LOCK_UN);
        if ($d !== null) return $d;
    }
    // si la fuente falla, servimos lo último que tengamos aunque esté caducado
    if (is_file($f)) return (json_decode((string)file_get_contents($f), true) ?: []) + ['desfasado' => true];
    out(['ok' => false, 'error' => 'El cronometraje no responde ahora mismo. Vuelve a intentarlo en un minuto.'], 503);
}

$v = $_GET['v'] ?? 'tramos';
$clase = (string)($_GET['clase'] ?? '-1');
if (!in_array($clase, CLASES, true)) out(['ok' => false, 'error' => 'Clase no válida'], 400);
$meta = ['fuente' => SRC . PRUEBA, 'fuente_nombre' => 'carrerasonline.es'];

if ($v === 'tramos') {
    $l = [];
    foreach (TRAMOS as $id => [$tc, $n, $km, $h]) $l[] = ['id' => $id, 'tc' => $tc, 'nombre' => $n, 'km' => $km, 'hora' => $h];
    out(['ok' => true, 'tramos' => $l, 'clases' => CLASES] + $meta);
}
if ($v === 'tramo') {
    $id = (string)($_GET['id'] ?? '');
    if (!isset(TRAMOS[$id])) out(['ok' => false, 'error' => 'Tramo no válido'], 400);
    $d = cached("tramo_{$id}_{$clase}", function () use ($id, $clase) {
        $h = fetch('clasif_manga.php', ['idManga' => $id, 'grupo' => -1, 'clase' => $clase, 'copa' => COPA, 'intermedios' => 0, 'acumulado' => 1]);
        if ($h === null) return null;
        $t = tablas($h, inscritos());
        return ['tramo' => tabla($t, '/^TC/i'), 'acumulado' => tabla($t, '/ACUMULADO/i'), 'actualizado' => date('H:i:s')];
    });
    out(['ok' => true, 'id' => $id, 'tc' => TRAMOS[$id][0], 'nombre' => TRAMOS[$id][1]] + $d + $meta);
}
if ($v === 'final') {
    $d = cached("final_{$clase}", function () use ($clase) {
        $h = fetch('clasif_final.php', ['grupo' => -1, 'clase' => $clase, 'copa' => COPA]);
        if ($h === null) return null;
        return ['final' => tabla(tablas($h, inscritos()), '/CLASIFICACI/i'), 'actualizado' => date('H:i:s')];
    });
    out(['ok' => true] + $d + $meta);
}
if ($v === 'abandonos') {
    $d = cached('abandonos', function () {
        $h = fetch('abandonos.php', ['idManga' => 0]);
        if ($h === null) return null;
        $ins = inscritos();
        $l = [];
        preg_match_all('#<tr.*?</tr>#s', $h, $trs);
        foreach ($trs[0] as $tr) {
            preg_match_all('#<t[dh][^>]*>(.*?)</t[dh]>#s', $tr, $c);
            $cells = array_map('clean', $c[1]);
            if (count($cells) >= 6 && preg_match('/^\d+$/', $cells[0])) {
                $i = $ins[$cells[0]] ?? null;
                $l[] = ['dorsal' => $cells[0], 'pilotos' => $i['pilotos'] ?? nice($cells[2] ?? ''), 'coche' => $i['coche'] ?? nice($cells[3] ?? ''),
                    'razon' => preg_replace('/\btc(\d+)/i', 'TC$1', ucfirst(mb_strtolower(end($cells), 'UTF-8'))), 'deyscom' => $i ? $i['deyscom'] : stripos(implode(' ', $cells), EQUIPO) !== false];
            }
        }
        return ['abandonos' => $l, 'actualizado' => date('H:i:s')];
    });
    out(['ok' => true] + $d + $meta);
}
out(['ok' => false, 'error' => 'Vista no válida'], 400);
