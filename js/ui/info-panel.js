import { scoreRating } from "../core/score-presentation.js?v=4.0.606";
import { formatNumber as localizedNumber, getLanguage, getLocale, t } from "../i18n.js?v=4.0.606";
import { forecastDateKeyInTimeZone, visibleForecastDays } from "../core/forecast-calendar.js?v=4.0.606";
import { presentActiveRavScoreExplanation } from "../core/ravscore-integrated-explanation-presenter.js?v=4.0.606";
import { bestTimeSelectionReasonI18nKey } from "../core/best-time-policy.js?v=4.0.606";

export const hasNumber = value => value !== null && value !== undefined && value !== '' && typeof value !== 'boolean' && Number.isFinite(Number(value));
const formatMetric = (value, suffix, digits = 1) => hasNumber(value) ? `${localizedNumber(value, { minimumFractionDigits:digits, maximumFractionDigits:digits })} ${suffix}` : t('common.missing');
const compass = value => {
  if (!hasNumber(value)) return "–";
  const names = getLanguage() === 'da' ? ["N", "NØ", "Ø", "SØ", "S", "SV", "V", "NV"] : ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return `${names[Math.round(Number(value) / 45) % 8]} ${Math.round(Number(value))}°`;
};
const dayLabel = iso => new Intl.DateTimeFormat(getLocale(), { weekday:"short" }).format(new Date(iso)).replace(".", "");
const dateLabel = iso => new Intl.DateTimeFormat(getLocale(), { day:"numeric", month:"short" }).format(new Date(iso)).replace(".", "");
const hourLabel = iso => new Intl.DateTimeFormat(getLocale(), { hour:"2-digit", minute:"2-digit" }).format(new Date(iso));
const directionArrow = (value, type = "current") => {
  if (!hasNumber(value)) return '<span class="direction-arrow unavailable" aria-hidden="true">↑</span>';
  // Vindretningen i datamodellen angiver, hvor vinden kommer FRA. Pilen viser, hvor den blæser HEN.
  const rotation = (Number(value) + (type === "wind" ? 180 : 0) + 360) % 360;
  const label = t(type === "wind" ? 'weather.windDirection' : 'weather.currentDirection');
  return `<span class="direction-arrow ${type}" style="--direction:${rotation}deg" title="${label}" aria-label="${label}">↑</span>`;
};
// Fælles renderer til både zonepanelet og alle prognosedage. Nye zoner får
// automatisk samme visning, fordi værdierne kommer fra zonens forecast/condition.
const directionMetric = (type, speed, speedSuffix, direction, digits = 1) => `<span class="direction-reading">${directionArrow(direction,type)}<span>${formatMetric(speed,speedSuffix,digits)} · ${compass(direction)}</span></span>`;
const mobilisationDefinition = () => t('score.mobilisationDefinition');
const scoreLabel = result => result?.available ? t(`map.${result.level}`) : t('score.unavailable');
const bestTimeReasonText = best => best?.selectionReason
  ? t(bestTimeSelectionReasonI18nKey(best.selectionReason))
  : t('score.bestTimeBody', { future:best?.isNow ? t('score.bestTimeFuture') : '' });

function groupForecastHours(forecast) {
  const groups = new Map();
  for (const hour of forecast?.hourly || []) {
    let date;
    try { date = forecastDateKeyInTimeZone(hour?.time); } catch { continue; }
    if (!groups.has(date)) groups.set(date, []);
    groups.get(date).push(hour);
  }
  return visibleForecastDays([...groups.entries()].map(([date, hours]) => ({ date, hours })));
}

function componentDetails(name, key, result, definition) {
  const rawReasons = result.componentReasons?.[key] || [];
  const componentScore = result.components?.[key];
  const componentLevel = scoreRating(componentScore).level;
  const weight = result.explanation?.weights?.[key];
  const contribution = result.explanation?.contributions?.[key];
  const calculation = Number.isFinite(Number(weight)) && Number.isFinite(Number(contribution))
    ? `<p class="score-calculation"><b>${t('score.contribution')}</b> ${t('score.calculation',{score:componentScore,weight:Math.round(weight*100),points:contribution})}</p>` : "";
  const weather=result.localWeather||{};
  const directionClass=result.explanation?.transportDiagnostics?.currentDirectionClass;
  const directionReason=directionClass==='INBOUND'?'inbound':directionClass==='ALONG_COAST'?'along':directionClass==='OUTBOUND'?'outbound':'unknown';
  const plainReason=key==='huntability'
    ? t('score.plainReason.huntability',{wind:formatMetric(weather.windSpeedMps,'m/s'),waves:formatMetric(weather.waveHeightM,'m')})
    : key==='transport'
      ? t(`score.plainReason.${directionReason}`,{current:formatMetric(weather.currentSpeedMps,'m/s',2)})
      : t('score.plainReason.mobilisation',{waves:formatMetric(weather.waveHeightM,'m')});
  const reasons=[plainReason];
  const historyReasons = Array.isArray(result.historyReasonCodes) ? result.historyReasonCodes : [];
  if (key==='transport' && historyReasons.some(code => code.startsWith('CURRENT_'))) {
    reasons.push(t('score.plainReason.incomplete'));
  }
  if (key==='release' && historyReasons.includes('WAVE_MOBILISATION_HISTORY_INCOMPLETE')) {
    reasons.push(t('score.plainReason.incompleteWaves'));
  }
  const technicalReasons=getLanguage()==='da' && rawReasons.length
    ? `<details class="component-technical-reasons"><summary>${t('score.debug.reasonDetails')}</summary><ul>${rawReasons.map(reason=>`<li>${escapeHtml(reason)}</li>`).join('')}</ul></details>` : '';
  return `<details class="component-detail"><summary><span>${name}</span><strong class="component-score ${componentLevel}">${componentScore ?? "–"}/100</strong></summary><div class="component-explanation"><p><b>${t('score.meaning')}</b> ${definition}</p>${calculation}<p><b>${t('score.why')}</b></p><ul>${reasons.map(reason => `<li>${escapeHtml(reason)}</li>`).join("")}</ul>${technicalReasons}</div></details>`;
}

function localPartDisplayName(zone, partName) {
  return partName === zone.id && zone.name ? zone.name : partName;
}

function localCoveragePanel(zone, result, {showMapButton=true} = {}) {
  const summary=result?.localCoverageSummary;
  if(!summary)return '';
  const rows=(summary.parts||[]).map(part=>`<li><b>${escapeHtml(localPartDisplayName(zone,part.name))}</b>: ${secondaryScoreMarkup(part)}</li>`).join('');
  const parts=(summary.parts||[]).map(part=>`${localPartDisplayName(zone,part.name)} (${secondaryScoreText(part)})`).join(', ');
  const winningPart=localPartDisplayName(zone,result.localCoverage?.winningPartName||result.localPartName||'');
  const translated=summary.kind==='single-part'
    ? {title:t('score.local.single.title'),text:t('score.local.single.text')}
    : summary.kind==='partial-zone'
      ? {title:t('score.local.partial.title'),text:t('score.local.partial.text',{
          valid:result.localCoverage?.validPartCount??0,
          expected:result.localCoverage?.expectedPartCount??0,
        })}
    : summary.kind==='whole-zone'
      ? {title:t('score.local.whole.title'),text:t('score.local.whole.text',{spread:result.localCoverage?.scoreSpread??0})}
      : summary.kind==='only-part'
        ? {title:t('score.local.only.title',{part:winningPart}),text:t('score.local.only.text',{part:winningPart,score:secondaryScoreText(result)})}
        : {title:t('score.local.several.title'),text:t('score.local.several.text',{parts})};
  const uncertain=result?.winningPartUncertain===true
    ? `<p class="history-quality-coverage"><b>${escapeHtml(t('score.historyIncomplete.short'))}:</b> ${escapeHtml(t('assistant.local.winnerUncertain'))}</p>`:'';
  return `<section class="local-coverage-panel ${escapeHtml(summary.kind)}"><p class="eyebrow dark">${t('score.local.question')}</p><h3>${escapeHtml(translated.title)}</h3><p>${escapeHtml(translated.text)}</p>${uncertain}${rows?`<ul>${rows}</ul>`:''}${showMapButton?`<button type="button" class="show-local-parts" data-show-local-parts>${t('score.local.showMap')}</button>`:''}</section>`;
}

function displayContextPanel(zone, result, context = {}) {
  if(context.scope === 'local'){
    const name=localPartDisplayName(zone,context.partName||result.localPartName)||t('common.unknown');
    return `<section class="display-context local"><p><b>${t('score.context.local')}</b> ${escapeHtml(name)} · ${hourLabel(context.time||result.time)}</p></section>`;
  }
  if(context.scope === 'local-weather-missing')return `<section class="display-context warning"><p><b>${t('score.context.weatherMissing')}</b> ${t('score.context.weatherMissingBody')}</p></section>`;
  if(context.scope === 'local-unavailable')return `<section class="display-context warning"><p><b>${t('score.unavailable')}:</b> ${getLanguage()==='da'?escapeHtml(result?.reasons?.[0]||t('score.noCandidateData')):t('score.noCandidateData')}</p><p>${t('score.context.unavailableBody')}</p></section>`;
  return '';
}

export function historyQualityWarning(result, { compact = false } = {}) {
  if (result?.scoreQuality !== 'HISTORY_INCOMPLETE') return '';
  const reasons = Array.isArray(result.historyReasonCodes) ? result.historyReasonCodes : [];
  const onlyLongerWaveHistory = result.historyCoverageHours === 48
    && reasons.length === 1 && reasons[0] === 'WAVE_MOBILISATION_HISTORY_INCOMPLETE';
  const body = t(onlyLongerWaveHistory
    ? 'score.historyIncomplete.waveBody' : 'score.historyIncomplete.body');
  const bounds = result?.scoreBounds;
  const visibleRange = hasNumber(bounds?.lower) && hasNumber(bounds?.upper)
    && Number(bounds.upper) > Number(bounds.lower);
  const rangeText = visibleRange
    ? t('score.historyIncomplete.range', {
      lower:localizedNumber(bounds.lower,{maximumFractionDigits:1}),
      upper:localizedNumber(bounds.upper,{maximumFractionDigits:1}),
      span:localizedNumber(bounds.modelUncertaintyPoints,{maximumFractionDigits:1}),
    })
    : '';
  if (compact) {
    const historyReasons = reasons.filter(code => typeof code === 'string').join(' ');
    return '<span class="score-quality-inline" title="' + escapeHtml(body) + '"'
      + (historyReasons ? ' data-history-reasons="' + escapeHtml(historyReasons) + '"' : '') + '>'
      + escapeHtml(t('score.historyIncomplete.short')
        + (visibleRange ? ` · ${t('score.historyIncomplete.compactRange', {
          lower:localizedNumber(bounds.lower,{maximumFractionDigits:1}),
          upper:localizedNumber(bounds.upper,{maximumFractionDigits:1}),
        })}` : '')) + '</span>';
  }
  const coverage = hasNumber(result.historyCoverageHours)
    && Number(result.historyCoverageHours) < 48
    ? '<p class="history-quality-coverage">'
      + escapeHtml(t('score.historyIncomplete.coverage', {
        hours: localizedNumber(result.historyCoverageHours, { maximumFractionDigits: 1 }),
      })) + '</p>'
    : '';
  return '<section class="display-context warning history-quality-warning" role="status">'
    + '<p><b>' + escapeHtml(t('score.historyIncomplete.title')) + '</b></p>'
    + '<p>' + escapeHtml(body) + '</p>'
    + (rangeText ? '<p>' + escapeHtml(rangeText) + '.</p>' : '')
    + coverage + '</section>';
}

const FEGGESUND_WAVE_PROXY_NOTICE_ID = 'FEGGESUND_NEIGHBOR_WAVE_PROXY';

function waveInputWarning(weather) {
  if (weather?.waveInputNoticeId !== FEGGESUND_WAVE_PROXY_NOTICE_ID) return '';
  return '<section class="display-context warning wave-input-warning" role="status">'
    + '<p><b>' + escapeHtml(t('weather.waveProxy.title')) + '</b></p>'
    + '<p>' + escapeHtml(t('weather.waveProxy.body')) + '</p>'
    + '</section>';
}

function secondaryScoreText(result) {
  if (result?.scoreQuality === 'UNAVAILABLE' || !hasNumber(result?.score)) {
    return t('score.unavailable');
  }
  const bounds=result?.scoreBounds;
  if(result.scoreQuality==='HISTORY_INCOMPLETE'
    &&hasNumber(bounds?.lower)&&hasNumber(bounds?.upper)
    &&Number(bounds.upper)>Number(bounds.lower)) {
    return `${localizedNumber(bounds.lower,{maximumFractionDigits:1})}–${localizedNumber(bounds.upper,{maximumFractionDigits:1})} · ${t('score.historyIncomplete.short')}`;
  }
  return localizedNumber(result.score,{maximumFractionDigits:1});
}

function secondaryScoreMarkup(result) {
  if (result?.scoreQuality === 'UNAVAILABLE' || !hasNumber(result?.score)) {
    return `<b>${escapeHtml(t('score.unavailable'))}</b>`;
  }
  return `<b>RavScore ${escapeHtml(localizedNumber(result.score,{maximumFractionDigits:1}))}</b>${historyQualityWarning(result,{compact:true})}`;
}




function integratedExplanationPanel(result) {
  const presentation = presentActiveRavScoreExplanation(result, { language:getLanguage() });
  if (!presentation.available) return '';
  const integrated=result.explanation?.transportDiagnostics?.engine==='INTEGRATED_COASTAL_PROCESS';
  if (!integrated) {
    const facts = presentation.facts.map(item => `<li>${escapeHtml(item)}</li>`).join('');
    return `<section class="state-explanation integrated-explanation"><p class="eyebrow dark">${t('score.recentMeaning')}</p><h3>${escapeHtml(presentation.title)}</h3><p>${escapeHtml(presentation.summary)}</p><details><summary>${t('score.historyDetails')}</summary><ul>${facts}</ul></details></section>`;
  }
  const summary=t('score.plainSummary',{
    score:result.score,
    transport:result.components?.transport??'–',
    mobilisation:result.components?.release??'–',
    huntability:result.components?.huntability??'–',
  });
  const facts=['score.plainHistoryCurrent','score.plainHistoryWaves','score.plainHistoryLimit']
    .map(key=>`<li>${escapeHtml(t(key))}</li>`).join('');
  const technicalFacts=presentation.facts.map(item=>`<li>${escapeHtml(item)}</li>`).join('');
  return `<section class="state-explanation integrated-explanation"><p class="eyebrow dark">${t('score.recentMeaning')}</p><h3>${t('score.readTitle')}</h3><p>${escapeHtml(summary)}</p><details><summary>${t('score.historyDetails')}</summary><ul>${facts}</ul></details><details class="model-technical-reasons"><summary>${t('score.debug.modelDetails')}</summary><ul>${technicalFacts}</ul></details></section>`;
}

const technicalScore = value => hasNumber(value)
  ? `${Math.round(Number(value))}/100`
  : t('common.missing');
const technicalDateTime = value => {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(getLocale(), {
      day:"2-digit", month:"2-digit", hour:"2-digit", minute:"2-digit",
    }).format(date)
    : t('common.missing');
};

function debugPanel(zone, result, condition) {
  const debugZone = result.localZone || zone;
  const debugCondition = result.localWeather || condition;
  const d = result.explanation?.transportDiagnostics || {};
  const mobilisation = result.explanation?.mobilisationDiagnostics || {};
  const integrated = d.engine === "INTEGRATED_COASTAL_PROCESS";
  const provider = debugCondition.providerLabel || debugCondition.provider || debugCondition.currentProvenance?.provider || "DMI";
  if (!integrated) return `<details class="debug-panel"><summary>${t('score.debug.summary')}</summary><div class="debug-content"><p class="debug-warning"><b>${t('score.debug.unavailable')}</b></p></div></details>`;
  const verified = d.measurementStatus === "VERIFIED";
  const held = d.measurementStatus === "NATIVE_CADENCE_HOLD";
  const currentMeasurement = verified
    ? `${compass(debugCondition.currentDirectionDeg)}`
    : held
      ? t('score.debug.nativeHold')
      : t('score.debug.noVerifiedCurrent');
  const currentDifference = verified && hasNumber(d.currentDirectionDifferenceDeg)
    ? `${Math.round(Number(d.currentDirectionDifferenceDeg))}°`
    : t('common.missing');
  const currentClass = verified
    ? t(d.currentDirectionClass === 'INBOUND' ? 'score.direction.inbound'
      : d.currentDirectionClass === 'OUTBOUND' ? 'score.direction.outbound'
        : 'score.direction.along')
    : t('score.direction.unknown');
  const memoryCoverage = hasNumber(d.currentMemoryCoverageHours)
    && hasNumber(d.currentMemoryWindowHours)
    ? `${Math.round(Number(d.currentMemoryCoverageHours))}/${Math.round(Number(d.currentMemoryWindowHours))} h · ${d.currentMemoryStatus || t('common.missing')}`
    : d.currentMemoryStatus || t('common.missing');
  const lastMileFactor = Number(d.lastMileDeliveryFactor);
  const lastMileEffect = d.lastMileScoreEffect === 'BOUNDED_SUPPLY_ATTENUATION_ONLY'
    && Number.isFinite(lastMileFactor)
    && lastMileFactor >= 0.85
    && lastMileFactor <= 1
    ? `×${localizedNumber(lastMileFactor, { minimumFractionDigits:2, maximumFractionDigits:2 })}`
    : t('common.missing');
  const structuralUncertainty = d.lastMileStructuralUncertainty === true
    ? t('common.yes')
    : t('common.no');
  const historyCoverage = hasNumber(result.historyCoverageHours)
    ? localizedNumber(result.historyCoverageHours, { maximumFractionDigits: 1 }) + ' h'
    : t('common.missing');
  const historyReasonCodes = Array.isArray(result.historyReasonCodes)
    && result.historyReasonCodes.length
    ? result.historyReasonCodes.join(', ')
    : t('common.missing');
  const scoreBounds = result?.scoreBounds;
  const scoreBoundsText = hasNumber(scoreBounds?.lower) && hasNumber(scoreBounds?.upper)
    && hasNumber(scoreBounds?.modelUncertaintyPoints)
    ? `${localizedNumber(scoreBounds.lower,{maximumFractionDigits:1})}–${localizedNumber(scoreBounds.upper,{maximumFractionDigits:1})} (${localizedNumber(scoreBounds.modelUncertaintyPoints,{maximumFractionDigits:1})})`
    : t('common.missing');
  const rows = [
    [t('score.debug.supply'), technicalScore(d.supplyPotential), t('score.debug.supplyMeaning')],
    [t('score.debug.lastMileFactor'), lastMileEffect, t('score.debug.lastMileMeaning')],
    [t('score.debug.transport'), technicalScore(d.transportPotential), t('score.debug.transportMeaning')],
    [t('score.debug.mobilisation'), technicalScore(mobilisation.mobilisationPotential), t('score.debug.mobilisationMeaning')],
  ].map(([name,value,meaning]) => `<tr><td>${name}</td><td>${value}</td><td>${meaning}</td></tr>`).join("");
  return `<details class="debug-panel"><summary>${t('score.debug.summary')}</summary><div class="debug-content">
    <p class="debug-warning"><b>${t('score.debug.integratedWarning')}</b> ${t('score.debug.gridCaveat')}</p>
    <div class="debug-grid">
      <div><span>${t('score.debug.zone')}</span><strong>${escapeHtml(debugZone.id)}</strong></div>
      <div><span>${t('score.debug.engine')}</span><strong>${t('score.debug.engineValue')}</strong></div>
      <div><span>${t('score.debug.quality')}</span><strong>${escapeHtml(result.scoreQuality || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.calibrationEligible')}</span><strong>${result.calibrationEligible === true ? t('common.yes') : t('common.no')}</strong></div>
      <div><span>${t('score.debug.historyCoverage')}</span><strong>${escapeHtml(historyCoverage)}</strong></div>
      <div><span>${t('score.debug.historyReasons')}</span><strong>${escapeHtml(historyReasonCodes)}</strong></div>
      <div><span>${t('score.debug.bounds')}</span><strong>${escapeHtml(scoreBoundsText)}</strong></div>
      <div><span>${t('score.debug.semantics')}</span><strong>${escapeHtml(result.scoreSemantics || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.tailReset')}</span><strong>${result.conservativeTailResetApplied === true ? t('common.yes') : t('common.no')}</strong></div>
      <div><span>${t('score.debug.source')}</span><strong>${escapeHtml(provider)}</strong></div>
      <div><span>${t('score.debug.onshore')}</span><strong>${compass(debugZone.onshoreDirectionDeg)}</strong></div>
      <div><span>${t('score.debug.directionSource')}</span><strong>${escapeHtml(debugZone.onshoreDirectionSource || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.currentStatus')}</span><strong>${escapeHtml(currentMeasurement)}</strong></div>
      <div><span>${t('score.debug.currentDifference')}</span><strong>${escapeHtml(currentDifference)}</strong></div>
      <div><span>${t('score.debug.currentClass')}</span><strong>${escapeHtml(currentClass)}</strong></div>
      <div><span>${t('score.debug.currentReference')}</span><strong>${technicalDateTime(d.currentReferenceAt)}</strong></div>
      <div><span>${t('score.debug.currentMemory')}</span><strong>${escapeHtml(memoryCoverage)}</strong></div>
      <div><span>${t('score.debug.currentTransition')}</span><strong>${escapeHtml(d.currentTransition || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.supply')}</span><strong>${technicalScore(d.supplyPotential)}</strong></div>
      <div><span>${t('score.debug.lastMileStatus')}</span><strong>${escapeHtml(d.lastMileStatus || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.lastMileFactor')}</span><strong>${lastMileEffect}</strong></div>
      <div><span>${t('score.debug.lastMileRange')}</span><strong>${structuralUncertainty}</strong></div>
      <div><span>${t('score.debug.transport')}</span><strong>${technicalScore(d.transportPotential)}</strong></div>
      <div><span>${t('score.debug.mobilisation')}</span><strong>${technicalScore(mobilisation.mobilisationPotential)}</strong></div>
      <div><span>${t('score.debug.waveStatus')}</span><strong>${escapeHtml(mobilisation.waveMemoryStatus || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.waveReference')}</span><strong>${technicalDateTime(mobilisation.waveLastVerifiedAt)}</strong></div>
      <div><span>${t('score.debug.waterContext')}</span><strong>${escapeHtml(result.explanation?.waterLevelContext?.phase || t('common.missing'))}</strong></div>
      <div><span>${t('score.debug.final')}</span><strong>${result.score ?? "–"}/100</strong></div>
    </div>
    <h4>${t('score.debug.stages')}</h4><div class="debug-table-wrap"><table class="debug-table"><thead><tr><th>${t('score.debug.stage')}</th><th>${t('score.debug.value')}</th><th>${t('score.debug.meaning')}</th></tr></thead><tbody>${rows}</tbody></table></div>
  </div></details>`;
}

function dayTabs(days, selected = 0, className = "forecast-day-tab") {
  return `<div class="day-tabs" role="tablist">${days.map((day,index) => `<button class="${className} ${index===selected?"active":""}" type="button" data-day-index="${index}" role="tab" aria-selected="${index===selected}"><span>${dayLabel(`${day.date}T12:00:00`)}</span><small>${dateLabel(`${day.date}T12:00:00`)}</small></button>`).join("")}</div>`;
}

function forecastPanel(days, zone, mode, history, currentWeather, currentResult, bestByDate = {}) {
  if (!days.length) return `<section class="forecast-section"><h3>${t('forecast.title')}</h3><p class="muted">${t('forecast.nextUpdate')}</p></section>`;
  const unavailable=day=>({hour:{time:`${day.date}T12:00:00`},result:{available:false,score:null,level:'unavailable',label:t('score.unavailable'),reasons:[t('score.noCandidateData')]},recommended:false,displayScope:'local-unavailable'});
  const summaries = days.map(day => {
    return { ...day, best:bestByDate[day.date]||unavailable(day) };
  });
  return `<section class="forecast-section" data-forecast-section>
    <div class="section-title-row"><div><p class="eyebrow dark">${t('score.plan')}</p><h3>${t('forecast.title')}</h3></div></div>
    <div class="forecast-score-strip">${summaries.map((day,index) => `<button type="button" class="forecast-score-day ${index===0?"active":""}" data-day-index="${index}"><span>${dayLabel(`${day.date}T12:00:00`)}</span><b class="day-score ${day.best.result.level}">${day.best.result.available ? day.best.result.score : "–"}</b>${historyQualityWarning(day.best.result,{compact:true})}<small>${dateLabel(`${day.date}T12:00:00`)}</small></button>`).join("")}</div>
    <div class="forecast-detail" data-forecast-detail></div>
    <script type="application/json" class="forecast-payload">${escapeScriptJson(JSON.stringify(summaries))}</script>
  </section>`;
}

function tidePanel(days, zone) {
  const scope = ({
    da: { label: 'Prognosepunkt for zonen', note: 'Tabellen følger zonens faste prognosepunkt hele dagen. Vandstanden ved den viste lokale kystdel kan være anderledes.' },
    de: { label: 'Prognosepunkt der Zone', note: 'Die Tabelle folgt den ganzen Tag dem festen Prognosepunkt der Zone. Der Wasserstand am angezeigten Küstenabschnitt kann abweichen.' },
    en: { label: 'Zone forecast point', note: 'The table uses the same zone forecast point throughout the day. The water level at the displayed local coastal section may differ.' },
  })[getLanguage()];
  const scopeMarkup = `<p class="muted" data-tide-zone-scope><b>${scope.label}: ${escapeHtml(zone.name)}</b><br>${scope.note}</p>`;
  if (!days.length) return `<section class="tide-section"><h3>${t('weather.hourlyWater')}</h3><p class="muted">${t('forecast.nextUpdate')}</p></section>`;
  return `<section class="tide-section" data-tide-section><div class="section-title-row"><div><p class="eyebrow dark">${t('weather.nextFiveDays')}</p><h3>${t('weather.hourlyWater')}</h3></div></div>${scopeMarkup}${dayTabs(days,0,"tide-day-tab")}<div data-tide-table></div><script type="application/json" class="tide-payload">${escapeScriptJson(JSON.stringify(days))}</script></section>`;
}

export function bindZoneInfoInteractions(element, zone, mode, history, options = {}) {
  if(element._ravLocalPartsHandler)element.removeEventListener('click',element._ravLocalPartsHandler);
  element._ravLocalPartsHandler = event => {
    if (event.target.closest('[data-show-local-parts]')) options.onShowLocalParts?.();
  };
  element.addEventListener('click',element._ravLocalPartsHandler);
  let forecastDate = options.forecastDate;
  let showTideDate;
  const forecastSection = element.querySelector("[data-forecast-section]");
  if (forecastSection) {
    const summaries = JSON.parse(forecastSection.querySelector(".forecast-payload").textContent);
    const detail = forecastSection.querySelector("[data-forecast-detail]");
    const render = index => {
      const day = summaries[index], best = day.best, h = best.hour || {}, r = best.result || {};
      const selectedHourWeather = {
        ...(day.hours?.find(hour => hour?.time === h.time) || {}),
        ...h,
      };
      forecastSection.querySelectorAll(".forecast-score-day").forEach((button,i) => { button.classList.toggle("active",i===index); button.setAttribute("aria-selected",String(i===index)); });
      detail.innerHTML = `<div class="forecast-selected"><div><h4>${capitalize(dayLabel(`${day.date}T12:00:00`))} ${dateLabel(`${day.date}T12:00:00`)}</h4>${best.recommended?`<p>${t('score.bestTime')} <b>${best.isNow?t('common.now'):hourLabel(h.time)}</b></p><p class="muted" data-best-time-selection-reason="${escapeHtml(best.selectionReason?.code || 'UNKNOWN')}">${bestTimeReasonText(best)}</p>${best.candidates?.length>1?`<details class="best-time-comparison"><summary>${t('score.compare')}</summary><ol>${best.candidates.slice(0,5).map(candidate=>`<li><span>${candidate.isNow?t('common.now'):hourLabel(candidate.time)}</span>${secondaryScoreMarkup(candidate)}</li>`).join("")}</ol></details>`:""}`:`<p>${t('score.noBestTime')}</p>`}</div><div class="score-badge ${r.level}"><strong>${r.available?r.score:"–"}</strong><span>RavScore</span></div></div>
        ${displayContextPanel(zone,r,{scope:best.displayScope,partName:r.localPartName,time:h.time})}
        ${historyQualityWarning(r)}
        ${waveInputWarning(selectedHourWeather)}
        ${localCoveragePanel(zone,r,{showMapButton:false})}
        <div class="component-list compact metric-sized">${componentDetails(t('score.huntability'),"huntability",r,t('score.huntabilityDefinition'))}${componentDetails(t('score.transport'),"transport",r,t('score.transportDefinition'))}${componentDetails(t('score.mobilisation'),"release",r,mobilisationDefinition())}</div>${r.available ? integratedExplanationPanel(r) : ""}
        <div class="metric-grid weather-grid"><div class="metric"><span>${t('weather.wind')}</span><strong>${directionMetric("wind",h.windSpeedMps,"m/s",h.windDirectionDeg)}</strong></div><div class="metric"><span>${t('weather.waves')}</span><strong>${formatMetric(h.waveHeightM,"m")}</strong></div><div class="metric"><span>${t('weather.waterLevel')}</span><strong>${formatMetric(h.waterLevelCm,"cm",0)}</strong></div><div class="metric"><span>${t('weather.current')}</span><strong>${directionMetric("current",h.currentSpeedMps,"m/s",h.currentDirectionDeg,2)}</strong></div><div class="metric"><span>${t('weather.waterTemperature')}</span><strong>${formatMetric(h.waterTemperatureC,"°C")}</strong></div></div>`;
    };
    forecastSection.querySelectorAll(".forecast-score-day").forEach((button,index) => button.addEventListener("click",()=>{
      render(index);
      showTideDate?.(summaries[index].date);
      options.onForecastDayChange?.(summaries[index].date);
    }));
    const initialDay = Math.max(0, summaries.findIndex(day=>day.date===options.forecastDate));
    forecastDate = summaries[initialDay].date;
    render(initialDay);
  }
  const tideSection = element.querySelector("[data-tide-section]");
  if (tideSection) {
    const days = JSON.parse(tideSection.querySelector(".tide-payload").textContent), table = tideSection.querySelector("[data-tide-table]");
    const render = index => {
      tideSection.querySelectorAll(".tide-day-tab").forEach((button,i)=>{button.classList.toggle("active",i===index);button.setAttribute("aria-selected",String(i===index));});
      const valid = days[index]?.hours.filter(h=>hasNumber(h.waterLevelCm)) ?? [];
      const levels = valid.map(h=>Number(h.waterLevelCm)); const min=Math.min(...levels), max=Math.max(...levels);
      table.innerHTML = valid.length ? `<div class="tide-extremes"><span>${t('weather.lowest')} <b>${Math.round(min)} cm</b></span><span>${t('weather.highest')} <b>${Math.round(max)} cm</b></span></div><div class="tide-table-wrap"><table class="tide-table"><thead><tr><th>${t('weather.time')}</th><th>${t('weather.waterLevel')}</th></tr></thead><tbody>${valid.map(h=>`<tr class="${Number(h.waterLevelCm)===min?"low":Number(h.waterLevelCm)===max?"high":""}"><td>${hourLabel(h.time)}</td><td>${Math.round(h.waterLevelCm)>0?"+":""}${Math.round(h.waterLevelCm)} cm</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">${t('weather.noWater')}</p>`;
    };
    tideSection.querySelectorAll(".tide-day-tab").forEach((button,index)=>button.addEventListener("click",()=>render(index)));
    // Follow the forecast by date. A manual water-level choice stays independent.
    showTideDate = date => render(days.findIndex(day => day.date === date));
    if (forecastDate) showTideDate(forecastDate);
    else render(0);
  }
}

function zonePanelHeader(zone, result, mode) {
  const modeName = t(mode === "waders" ? 'mode.waders' : 'mode.beachShort'), score = result.available ? result.score : "–";
  return `<button type="button" class="back-to-overview" data-close-zone>${t('score.backOverview')}</button><div class="zone-header"><div><h2>${escapeHtml(zone.name)}</h2><p class="zone-meta">${escapeHtml(zone.region)} · ${modeName}</p></div><div class="score-badge ${result.level}"><strong>${score}</strong><span>${escapeHtml(scoreLabel(result))}</span></div></div>`;
}

function zonePanelMetrics(result, condition) {
  return result.available ? `<div class="metric-grid weather-grid"><div class="metric"><span>${t('weather.wind')}</span><strong>${directionMetric("wind",condition.windSpeedMps,"m/s",condition.windDirectionDeg)}</strong></div><div class="metric"><span>${t('weather.waves')}</span><strong>${formatMetric(condition.waveHeightM,"m")}</strong></div><div class="metric"><span>${t('weather.waterLevel')}</span><strong>${formatMetric(condition.waterLevelCm,"cm",0)}</strong></div><div class="metric"><span>${t('weather.current')}</span><strong>${directionMetric("current",condition.currentSpeedMps,"m/s",condition.currentDirectionDeg,2)}</strong></div><div class="metric"><span>${t('weather.waterTemperature')}</span><strong>${formatMetric(condition.waterTemperatureC,"°C")}</strong></div></div>` : "";
}

export function showZoneMapPreview(element, zone, result, condition, mode, { displayContext, failed = false } = {}) {
  const detailStatus = failed ? ({
    da: "Zonedetaljerne kunne ikke hentes. Kortets valgte time vises stadig.",
    de: "Die Zonendetails konnten nicht geladen werden. Die gewählte Kartenstunde bleibt sichtbar.",
    en: "Zone details could not be loaded. The selected map hour is still shown.",
  })[getLanguage()] : t("forecast.loading");
  element.innerHTML = `${zonePanelHeader(zone, result, mode)}
    ${displayContextPanel(zone, result, displayContext)}
    ${historyQualityWarning(result)}
    ${waveInputWarning(condition)}
    ${zonePanelMetrics(result, condition)}
    <p class="muted zone-detail-status" role="status">${escapeHtml(detailStatus)}</p>`;
}

export function showZoneInfo(element, zone, result, condition, mode, options = {}) {
  const days = groupForecastHours(options.forecast);
  const componentHtml = result.available ? `<div class="component-list metric-sized">${componentDetails(t('score.huntability'),"huntability",result,t('score.huntabilityDefinition'))}${componentDetails(t('score.transport'),"transport",result,t('score.transportDefinition'))}${componentDetails(t('score.mobilisation'),"release",result,mobilisationDefinition())}</div>` : `<div class="metric-grid"><div class="metric"><span>${t('score.huntability')}</span><strong>–/100</strong></div><div class="metric"><span>${t('score.transport')}</span><strong>–/100</strong></div><div class="metric"><span>${t('score.mobilisation')}</span><strong>–/100</strong></div></div>`;
  element.innerHTML = `${zonePanelHeader(zone, result, mode)}
    ${localCoveragePanel(zone,result)}
    ${displayContextPanel(zone,result,options.displayContext)}
    ${historyQualityWarning(result)}
    ${waveInputWarning(condition)}
    ${componentHtml}
    ${result.available ? integratedExplanationPanel(result) : ""}
    ${result.available ? debugPanel(zone,result,condition) : ""}
    ${zonePanelMetrics(result, condition)}
    ${forecastPanel(days,zone,mode,options.history||{},condition,result,options.bestByDate||{})}${tidePanel(days,zone)}`;
}

function capitalize(value="") { return value.charAt(0).toUpperCase()+value.slice(1); }
function escapeScriptJson(value) { return value.replace(/</g,"\\u003c"); }
function escapeHtml(value = "") { return String(value).replace(/[&<>'"]/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "'":"&#39;", '"':"&quot;" })[char]); }
