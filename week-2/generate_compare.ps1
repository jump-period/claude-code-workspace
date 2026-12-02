# 식혜 + 김밥 + 김치 한 상 사진을 fal 모델 3종으로 생성해 비교
# 사용 전: FAL_KEY 사용자 환경변수 설정 필요

if (-not $env:FAL_KEY) { $env:FAL_KEY = [Environment]::GetEnvironmentVariable('FAL_KEY','User') }
if (-not $env:FAL_KEY) { Write-Error "FAL_KEY 환경변수가 없습니다."; exit 1 }

$models = [ordered]@{
    "z-image-turbo"  = "fal-ai/z-image/turbo"
    "seedream5-lite" = "fal-ai/bytedance/seedream/v5/lite/text-to-image"
    "flux-schnell"   = "fal-ai/flux/schnell"
}

$prompt = "A Korean snack table set: a plate of sliced gimbap (seaweed rice rolls showing colorful fillings of yellow pickled radish, spinach, carrot, egg and ham), a small bowl of red napa cabbage kimchi, and a glass of sikhye (traditional Korean sweet rice punch, pale cloudy drink with floating rice grains and a few pine nuts). Professional food photography, 45-degree angle, warm wooden table, soft natural window light, shallow depth of field, appetizing, high detail, no text, no people"

$headers = @{ Authorization = "Key $env:FAL_KEY"; "Content-Type" = "application/json" }
$outDir = Join-Path $PSScriptRoot "compare"
New-Item -ItemType Directory -Force $outDir | Out-Null

foreach ($m in $models.Keys) {
    $body = @{ prompt = $prompt; image_size = "square_hd"; num_images = 1 } | ConvertTo-Json
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    $sw = [Diagnostics.Stopwatch]::StartNew()
    try {
        $res = Invoke-RestMethod -Method Post -Uri "https://fal.run/$($models[$m])" -Headers $headers -Body $bytes -TimeoutSec 300
        $url = $res.images[0].url
        $ext = if ($url -match '\.(jpe?g|webp)(\?|$)') { $Matches[1] } else { "png" }
        $out = Join-Path $outDir "$m.$ext"
        Invoke-WebRequest -Uri $url -OutFile $out
        Write-Output ("OK   {0} ({1:N1}s) -> {2}" -f $m, $sw.Elapsed.TotalSeconds, $out)
    } catch {
        Write-Output "FAIL $m : $($_.Exception.Message) $($_.ErrorDetails.Message)"
    }
}
