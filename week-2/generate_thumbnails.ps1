# fal 모델 3종으로 가정식 백반 썸네일 4장씩 생성
# 사용 전: $env:FAL_KEY = "발급받은 키"  (키는 직접 입력하세요)

if (-not $env:FAL_KEY) { $env:FAL_KEY = [Environment]::GetEnvironmentVariable('FAL_KEY','User') }
if (-not $env:FAL_KEY) { Write-Error "FAL_KEY 환경변수가 없습니다."; exit 1 }

$models = [ordered]@{
    "z-image-turbo"  = "fal-ai/z-image/turbo"
    "seedream5-lite" = "fal-ai/bytedance/seedream/v5/lite/text-to-image"
    "flux-schnell"   = "fal-ai/flux/schnell"
}

$style = "professional food photography, overhead 45-degree angle, served in a traditional Korean ceramic bowl on a warm wooden table, soft natural window light, shallow depth of field, appetizing, high detail, no text, no people"

$dishes = [ordered]@{
    "muguk"     = "Korean beef and radish soup (sogogi muguk), clear savory broth with thin square slices of translucent white radish, tender beef pieces, chopped green onions, steam rising"
    "sigeumchi" = "Korean seasoned spinach side dish (sigeumchi namul), bright green blanched spinach dressed with sesame oil, minced garlic and toasted sesame seeds, small banchan plate"
    "gamja"     = "Korean braised potatoes (gamja jorim), glossy soy-glazed cubed potatoes with onion and carrot, sprinkled with sesame seeds, shiny caramelized sauce"
    "jeyuk"     = "Korean spicy stir-fried pork (jeyuk bokkeum), red gochujang-glazed pork slices with onions, green onions and green chili, lettuce and perilla leaves on the side"
}

$headers = @{ Authorization = "Key $env:FAL_KEY"; "Content-Type" = "application/json" }

foreach ($m in $models.Keys) {
    $outDir = Join-Path $PSScriptRoot "thumbnails\$m"
    New-Item -ItemType Directory -Force $outDir | Out-Null
    foreach ($d in $dishes.Keys) {
        $body = @{ prompt = "$($dishes[$d]), $style"; image_size = "square_hd"; num_images = 1 } | ConvertTo-Json
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
        try {
            $res = Invoke-RestMethod -Method Post -Uri "https://fal.run/$($models[$m])" -Headers $headers -Body $bytes -TimeoutSec 300
            $url = $res.images[0].url
            $ext = if ($url -match '\.(jpe?g|webp)(\?|$)') { $Matches[1] } else { "png" }
            $out = Join-Path $outDir "$d.$ext"
            Invoke-WebRequest -Uri $url -OutFile $out
            Write-Output "OK   $m / $d -> $out"
        } catch {
            Write-Output "FAIL $m / $d : $($_.Exception.Message) $($_.ErrorDetails.Message)"
        }
    }
}
