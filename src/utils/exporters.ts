import { BrandKit, Project } from '../types/studio';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'projeto-universal-creator'
  );
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectToMarkdown(project: Project, brandKit?: BrandKit): void {
  const lines: string[] = [
    `# ${project.title}`,
    `> ${project.subtitle}`,
    '',
    brandKit?.watermarkEnabled ? `- **Selo Editorial:** ${brandKit.brandName} — *${brandKit.tagline}*` : '',
    `- **Departamento:** ${project.department}`,
    `- **Formato:** ${project.format.toUpperCase()}`,
    `- **Público-alvo:** ${project.audience}`,
    `- **Tom editorial:** ${project.tone}`,
    '',
    '---',
    '',
  ].filter((l) => l !== undefined);

  project.sections.forEach((sec, idx) => {
    lines.push(`## ${idx + 1}. ${sec.title}`);
    if (sec.subtitle) lines.push(`*${sec.subtitle}* (${sec.durationOrTag})`);
    lines.push('');

    sec.blocks.forEach((b) => {
      if (b.type === 'heading') {
        lines.push(`### ${b.content}`);
      } else if (b.type === 'paragraph') {
        lines.push(b.content);
      } else if (b.type === 'callout') {
        lines.push(`> **${b.title || 'Destaque'}:** ${b.content}`);
      } else if (b.type === 'keypoints' || b.type === 'planner') {
        if (b.title) lines.push(`#### ${b.title}`);
        if (b.content) lines.push(b.content);
        (b.items || []).forEach((item) => lines.push(`- ${item}`));
      } else if (b.type === 'image') {
        lines.push(`#### [Diagrama Interativo] ${b.title || 'Arte Visual'}`);
        if (b.content) lines.push(`*Legenda:* ${b.content}`);
        if (b.hotspots && b.hotspots.length > 0) {
          lines.push('**Pontos Interativos Mapeados:**');
          b.hotspots.forEach((h, hIdx) => {
            lines.push(`${hIdx + 1}. **${h.label}** (${h.category || 'Destaque'}): ${h.description}`);
          });
        }
      } else if (b.type === 'dialogue') {
        lines.push(`> **💬 ${b.characterName || 'Personagem'} (${b.characterRole || 'Mentor'}):** "${b.content}"`);
      } else if (b.type === 'slide') {
        lines.push(`#### [Slide] ${b.title || 'Quadro Visual'}`);
        lines.push(`- **Conteúdo:** ${b.content}`);
        if (b.slideVisualHint) lines.push(`- **Direção Visual:** ${b.slideVisualHint}`);
      } else if (b.type === 'exercise') {
        lines.push(`#### [Exercício] ${b.title || 'Atividade'}`);
        if (b.question) lines.push(`**Pergunta:** ${b.question}`);
        (b.options || []).forEach((opt, oIdx) => {
          const mark = b.correctIndex === oIdx ? 'x' : ' ';
          lines.push(`- [${mark}] ${opt}`);
        });
        if (b.explanation) lines.push(`*Comentário do gabarito:* ${b.explanation}`);
      }
      lines.push('');
    });

    lines.push('---', '');
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `${slugify(project.title)}.md`);
}

export function exportProjectToWordDoc(project: Project, brandKit?: BrandKit): void {
  const accent = brandKit?.primaryColor || '#7656ee';

  const sectionsHtml = project.sections
    .map((sec) => {
      const blocksHtml = sec.blocks
        .map((b) => {
          if (b.type === 'heading') {
            return `<h3 style="color:#2b235a;margin-top:18px;">${escapeHtml(b.content)}</h3>`;
          }
          if (b.type === 'paragraph') {
            return `<p style="line-height:1.65;color:#1f2937;">${escapeHtml(b.content)}</p>`;
          }
          if (b.type === 'callout') {
            return `<div style="background:#f4f1ff;border-left:4px solid ${escapeHtml(
              accent
            )};padding:12px 16px;margin:14px 0;">
              <strong>${escapeHtml(b.title || 'Destaque')}</strong>
              <p style="margin:6px 0 0;">${escapeHtml(b.content)}</p>
            </div>`;
          }
          if (b.type === 'image' && b.imageUrl) {
            const hsHtml =
              b.hotspots && b.hotspots.length > 0
                ? `<ol style="text-align:left;font-size:12px;color:#1f2937;background:#f8fafc;padding:10px 26px;border-radius:8px;margin-top:8px;">${b.hotspots
                    .map(
                      (h) =>
                        `<li><strong>${escapeHtml(h.label)}</strong>: ${escapeHtml(h.description)}</li>`
                    )
                    .join('')}</ol>`
                : '';
            return `<div style="margin:16px 0;text-align:center;">
              <img src="${b.imageUrl}" alt="${escapeHtml(b.title || 'Ilustração')}" style="max-width:100%;border-radius:8px;" />
              <p style="font-size:12px;color:#6b7280;margin-top:4px;"><em>${escapeHtml(b.content || b.title || '')}</em></p>
              ${hsHtml}
            </div>`;
          }
          if (b.type === 'dialogue') {
            return `<div style="background:#fdf2f8;border-left:4px solid #e943a7;padding:12px 16px;margin:14px 0;">
              <strong>${escapeHtml(b.characterName || 'Personagem')} (${escapeHtml(b.characterRole || '')})</strong>
              <p style="margin:6px 0 0;">&ldquo;${escapeHtml(b.content)}&rdquo;</p>
            </div>`;
          }
          if (b.type === 'keypoints' || b.type === 'planner') {
            const lis = (b.items || []).map((i) => `<li>${escapeHtml(i)}</li>`).join('');
            return `<div style="margin:14px 0;">
              <strong>${escapeHtml(b.title || 'Pontos-Chave')}</strong>
              <p style="margin:4px 0;">${escapeHtml(b.content)}</p>
              <ul>${lis}</ul>
            </div>`;
          }
          if (b.type === 'slide') {
            return `<div style="border:1px solid #d1d5db;border-radius:8px;padding:12px;margin:14px 0;background:#f9fafb;">
              <strong>[Slide] ${escapeHtml(b.title || '')}</strong>
              <p style="margin:6px 0;">${escapeHtml(b.content)}</p>
            </div>`;
          }
          if (b.type === 'exercise') {
            const opts = (b.options || [])
              .map(
                (o, idx) =>
                  `<li>${escapeHtml(o)} ${b.correctIndex === idx ? '<strong>(Gabarito)</strong>' : ''}</li>`
              )
              .join('');
            return `<div style="border:1px solid #e5e7eb;padding:12px 16px;margin:14px 0;">
              <strong>${escapeHtml(b.title || 'Exercício')}</strong>
              <p>${escapeHtml(b.question || b.content)}</p>
              <ol type="A">${opts}</ol>
              ${
                b.explanation
                  ? `<p style="font-size:12px;color:#047857;"><em>Explicação: ${escapeHtml(b.explanation)}</em></p>`
                  : ''
              }
            </div>`;
          }
          return '';
        })
        .join('\n');

      return `<section style="page-break-inside:avoid;margin-bottom:28px;">
        <h2 style="color:#172039;border-bottom:1px solid #e5e7eb;padding-bottom:6px;">${escapeHtml(sec.title)}</h2>
        <p style="color:#6b7280;font-size:13px;margin-top:0;">${escapeHtml(sec.subtitle)} · ${escapeHtml(
        sec.durationOrTag
      )}</p>
        ${blocksHtml}
      </section>`;
    })
    .join('\n');

  const brandHeader = brandKit?.watermarkEnabled
    ? `${escapeHtml(brandKit.brandName)} · ${escapeHtml(project.department)}`
    : `Universal Creator AI Studio · ${escapeHtml(project.department)}`;

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(project.title)}</title>
</head>
<body style="font-family:Calibri,Arial,sans-serif;max-width:760px;margin:32px auto;color:#172039;">
  <div style="border-bottom:3px solid ${escapeHtml(accent)};padding-bottom:18px;margin-bottom:26px;">
    <p style="color:${escapeHtml(accent)};font-weight:bold;text-transform:uppercase;font-size:11px;letter-spacing:1.5px;">${brandHeader}</p>
    <h1 style="font-size:28px;margin:6px 0;">${escapeHtml(project.title)}</h1>
    <p style="color:#4b5563;font-size:15px;">${escapeHtml(project.subtitle)}</p>
    <p style="color:#6b7280;font-size:12px;">Público: ${escapeHtml(project.audience)} | Tom: ${escapeHtml(
    project.tone
  )}</p>
  </div>
  ${sectionsHtml}
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  downloadBlob(blob, `${slugify(project.title)}.doc`);
}

export function exportProjectToJson(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  downloadBlob(blob, `${slugify(project.title)}.ucai.json`);
}
