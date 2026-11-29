# Audyt danych (read-only): nic nie zmienia, tylko wypisuje raport. Uruchom: powershell -File scripts\audit.ps1
# Kod skryptu jest ASCII, bo PowerShell 5.1 psuje polskie znaki w plikach .ps1 bez BOM.
param([string]$Data = (Join-Path $PSScriptRoot "..\data"))
$ErrorActionPreference = "Stop"
$Data = (Resolve-Path $Data).Path
function ReadJson($rel) { Get-Content (Join-Path $Data $rel) -Raw -Encoding UTF8 | ConvertFrom-Json }

$cfg = ReadJson "timeline.json"
$files = @("empires", "archaeology", "biblical-events", "biblical-books", "canon-books", "locations", "sources")
$files += @($cfg.narrativeFiles | ForEach-Object { "narratives/$_" })
$files += @($cfg.formationFiles | ForEach-Object { "formation/$_" })

$all = New-Object System.Collections.ArrayList
foreach ($f in $files) {
  foreach ($r in (ReadJson "$f.json").records) { $r | Add-Member -NotePropertyName _file -NotePropertyValue $f -Force; [void]$all.Add($r) }
}
$rows = @{}; foreach ($g in $cfg.groups) { foreach ($r in $g.rows) { $rows[$r.id] = $g.id } }
$byId = @{}; $dupIds = @()
foreach ($r in $all) { if ($byId.ContainsKey($r.id)) { $dupIds += $r.id }; $byId[$r.id] = $r }

$known = @(
  "id","name","type","category","startYear","endYear","description","relatedLocations","relatedEvents","references",
  "region","confidence","historicalSignificance","biblicalSignificance","culture","language","articles","wiki","layer","color","areaColor",
  "geometry","aliases","noLink","abbr","section","order","compositionPlace","compositionAuthors","compositionSources","stages",
  "tradition","dating","languageGenre","structure","sourcesNote","witnesses","canonicity","debates",
  "passage","ancientContext","compositionNote","fulfillment","teaching","typology","author","publisher","year","_file")
$confs = @("established","probable","approximate","disputed")
$issues = [ordered]@{}
function Add-Issue($k, $msg) { if (-not $issues.Contains($k)) { $issues[$k] = New-Object System.Collections.ArrayList }; [void]$issues[$k].Add($msg) }

foreach ($id in $dupIds) { Add-Issue "ERROR duplicate id" $id }
foreach ($r in $all) {
  $id = $r.id; $isLoc = $r._file -eq "locations"; $isSrc = $r._file -eq "sources"
  foreach ($p in $r.PSObject.Properties.Name) { if ($known -notcontains $p) { Add-Issue "WARN unknown field" "$id.$p" } }
  foreach ($f in "relatedLocations", "relatedEvents") {
    $v = $r.$f
    if ($null -ne $v -and @($v).Count -eq 0) { Add-Issue "INFO empty array (noise)" "$id.$f" }
    foreach ($o in @($v)) { if ($o -and -not $byId.ContainsKey($o)) { Add-Issue "ERROR dangling relation" "$id.$f -> $o" } }
  }
  if ($r.references -and @($r.references).Count -eq 0) { Add-Issue "INFO empty array (noise)" "$id.references" }
  if (-not $isLoc -and -not $isSrc -and -not $rows.ContainsKey($r.category)) { Add-Issue "ERROR category without row" "$id -> $($r.category)" }
  if ($null -ne $r.startYear -and $null -ne $r.endYear -and $r.startYear -gt $r.endYear) { Add-Issue "ERROR startYear > endYear" $id }
  foreach ($y in $r.startYear, $r.endYear) { if ($null -ne $y -and ($y -lt $cfg.range.min -or $y -gt $cfg.range.max)) { Add-Issue "WARN year outside axis range" "$id ($y)"; break } }
  if ($r.geometry) {
    $n = @($r.geometry.coords).Count
    $min = @{ point = 1; area = 3; route = 2 }[$r.geometry.kind]
    if (-not $min) { Add-Issue "ERROR bad geometry kind" $id } elseif ($r.geometry.kind -ne "point" -and $n -lt $min) { Add-Issue "ERROR too few coords" $id }
  }
  if (-not $isSrc) {
    if (-not $r.description -or $r.description.Length -lt 40) { Add-Issue "WARN description missing or <40 chars" $id }
    if ($r.confidence -and $confs -notcontains $r.confidence) { Add-Issue "ERROR bad confidence" "$id ($($r.confidence))" }
    if (-not $r.confidence -and -not $isLoc) { Add-Issue "INFO no confidence" $id }
    if (-not $r.wiki) { Add-Issue "INFO no wiki link" $id }
    if (-not (@($r.relatedEvents) + @($r.relatedLocations) | Where-Object { $_ })) { Add-Issue "INFO no outgoing relations" $id }
  }
  foreach ($ref in @($r.references)) { if ($ref -match "^(src|bib)-" -and -not $byId.ContainsKey($ref)) { Add-Issue "WARN reference looks like id but is missing" "$id -> $ref" } }
}

# Records nobody points to and that point nowhere (isolated).
$incoming = @{}
foreach ($r in $all) { foreach ($o in @($r.relatedEvents) + @($r.relatedLocations)) { if ($o) { $incoming[$o] = 1 } } }
foreach ($r in $all) {
  if ($r._file -ne "sources" -and -not $incoming.ContainsKey($r.id) -and -not (@($r.relatedEvents) + @($r.relatedLocations) | Where-Object { $_ })) { Add-Issue "WARN isolated (no relations either way)" $r.id }
}
# Sources never cited.
$cited = @{}; foreach ($r in $all) { foreach ($ref in @($r.references)) { if ($ref) { $cited[$ref] = 1 } } }
foreach ($r in $all | Where-Object { $_._file -eq "sources" }) { if (-not $cited.ContainsKey($r.id)) { Add-Issue "WARN source never cited" $r.id } }
# Possible duplicates: same wiki or same name.
foreach ($grp in $all | Where-Object { $_.wiki } | Group-Object wiki | Where-Object Count -gt 1) {
  Add-Issue "REVIEW same wiki (merge candidates)" ((($grp.Group | ForEach-Object { $_.id }) -join ", "))
}
foreach ($grp in $all | Group-Object name | Where-Object Count -gt 1) { Add-Issue "REVIEW same name" ((($grp.Group | ForEach-Object { $_.id }) -join ", ")) }

"Records: $($all.Count) in $($files.Count) files; rows: $($rows.Count)"
"Types: " + (($all | Group-Object type | Sort-Object Count -Descending | ForEach-Object { "$($_.Name):$($_.Count)" }) -join " ")
""
foreach ($k in $issues.Keys) {
  "== $k ($($issues[$k].Count))"
  $issues[$k] | Select-Object -First 25 | ForEach-Object { "   $_" }
  if ($issues[$k].Count -gt 25) { "   ... +$($issues[$k].Count - 25) more" }
}
$errors = ($issues.Keys | Where-Object { $_ -like "ERROR*" } | ForEach-Object { $issues[$_].Count } | Measure-Object -Sum).Sum
""
"Errors: $([int]$errors)"
