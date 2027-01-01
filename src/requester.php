<?php
$url     = $_GET['url'];
$method  = $_SERVER['REQUEST_METHOD'];
$headers = [];
$body    = file_get_contents('php://input');

foreach (getallheaders() as $key => $value) {
    if (strtolower($key) !== 'host') {
        $headers[] = "$key: $value";
    }
}

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, false);

curl_setopt($ch, CURLOPT_HEADERFUNCTION, function ($ch, $header) {
    if (preg_match('/^HTTP\/\S+\s+(\d+)/i', $header, $m)) {
        http_response_code((int) $m[1]);

    } elseif (strpos($header, ':') !== false) {
        header(trim($header), false);
    }

    return strlen($header);
});

curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($ch, $data) {
    echo $data;
    flush();
    return strlen($data);
});

curl_exec($ch);
curl_close($ch);
