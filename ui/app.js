const API_ENDPOINT = '/api/code-review';

const STATUS_LABELS = {
  approved: 'Approved',
  changes_requested: 'Changes requested',
  blocked: 'Blocked',
  informational: 'Informational'
};

const METRIC_LABELS = {
  total_issues: 'Total issues',
  blocking_issues: 'Blocking issues',
  files_with_issues: 'Files touched',
  tests_requested: 'Tests requested',
  estimated_fix_time_minutes: 'Est. fix time (min)'
};

const ISSUE_STATUS_LABELS = {
  open: 'Open',
  pending_verification: 'Pending verification',
  resolved: 'Resolved',
  risk_accepted: 'Risk accepted',
  wont_fix: "Won't fix"
};

document.addEventListener('DOMContentLoaded', () => {
  bootstrap().catch((error) => {
    const layout = document.querySelector('.layout');
    layout.innerHTML = '';
    const card = document.createElement('section');
    card.className = 'card full';
    const heading = document.createElement('h2');
    heading.textContent = 'Unable to load review';
    const message = document.createElement('p');
    message.textContent = error.message || String(error);
    card.append(heading, message);
    layout.append(card);
    console.error(error);
  });
});

async function bootstrap() {
  const data = await loadReview();
  updateHeader(data);
  renderSummary(data);
  renderMetrics(data.metrics);
  renderSeverity(data.summary?.severity_counts);
  renderIssues(data.issues);
  renderActions(data.actions);
  renderFiles(data.files);
  renderNotes(data.notes);
}

async function loadReview() {
  const response = await fetch(API_ENDPOINT, {
    headers: { Accept: 'application/json' }
  });
  if (!response.ok) {
    throw new Error(`Fetch failed with status ${response.status}`);
  }
  return response.json();
}

function updateHeader(data) {
  const subtitle = document.getElementById('header-subtitle');
  const statusContainer = document.getElementById('header-status');
  subtitle.textContent = '';
  statusContainer.innerHTML = '';

  if (!data) {
    subtitle.textContent = 'Awaiting review data';
    return;
  }

  document.title = `${STATUS_LABELS[data.overall_status] || 'Code review'} | Vibe Diary`;

  const metadata = data.metadata || {};
  const scopeDescription = describeScope(metadata.review_scope);
  const generatedAt = data.generated_at ? formatDate(data.generated_at) : '';
  const pieces = [];

  if (data.review_id) pieces.push(`Review ${data.review_id}`);
  if (generatedAt) pieces.push(generatedAt);
  if (scopeDescription) pieces.push(scopeDescription);

  subtitle.textContent = pieces.join(' | ') || 'Latest automated review';

  if (data.overall_status) {
    statusContainer.append(createStatusPill(data.overall_status));
  }

  if (data.metrics?.total_issues !== undefined) {
    const total = document.createElement('span');
    total.className = 'status-pill';
    total.dataset.tone = 'informational';
    total.textContent = `${data.metrics.total_issues} issues`;
    statusContainer.append(total);
  }
}

function renderSummary(data) {
  const container = document.getElementById('summary');
  container.innerHTML = '';

  const summary = data.summary || {};
  const metadata = data.metadata || {};

  const statusPill = data.overall_status ? createStatusPill(data.overall_status) : null;
  const headline = document.createElement('h2');
  headline.textContent = summary.headline || 'Review summary';

  const headerWrap = document.createElement('div');
  headerWrap.className = 'summary-headline';
  if (statusPill) headerWrap.append(statusPill);
  headerWrap.append(headline);

  if (summary.details) {
    const details = document.createElement('p');
    details.textContent = summary.details;
    headerWrap.append(details);
  }

  container.append(headerWrap);

  const meta = document.createElement('div');
  meta.className = 'summary-meta';

  if (metadata.reviewer) {
    const reviewerLine = document.createElement('p');
    reviewerLine.textContent = metadata.role
      ? `${metadata.reviewer} | ${metadata.role}`
      : metadata.reviewer;
    meta.append(reviewerLine);
  }

  const when = data.generated_at ? formatDate(data.generated_at) : '';
  if (when || metadata.tool_name) {
    const tool = document.createElement('p');
    const parts = [];
    if (when) parts.push(when);
    if (metadata.tool_name) {
      const version = metadata.tool_version ? ` ${metadata.tool_version}` : '';
      parts.push(`${metadata.tool_name}${version}`);
    }
    tool.textContent = parts.join(' | ');
    meta.append(tool);
  }

  if (metadata.review_scope) {
    const scope = describeScope(metadata.review_scope);
    if (scope) {
      const scopeLine = document.createElement('p');
      scopeLine.textContent = scope;
      meta.append(scopeLine);
    }
  }

  if (metadata.links?.length) {
    const linksWrap = document.createElement('p');
    linksWrap.textContent = 'Links: ';
    metadata.links.forEach((href, index) => {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = formatLinkLabel(href);
      link.target = '_blank';
      link.rel = 'noreferrer';
      linksWrap.append(link);
      if (index < metadata.links.length - 1) {
        linksWrap.append(document.createTextNode(' | '));
      }
    });
    meta.append(linksWrap);
  }

  if (meta.childElementCount) {
    container.append(meta);
  }

  if (summary.key_points?.length) {
    const list = document.createElement('ul');
    list.className = 'summary-points';
    summary.key_points.forEach((point) => {
      const item = document.createElement('li');
      item.textContent = point;
      list.append(item);
    });
    container.append(list);
  }
}

function renderMetrics(metrics = {}) {
  const container = document.getElementById('metrics');
  container.innerHTML = '';

  const heading = document.createElement('h2');
  heading.textContent = 'Metrics';
  container.append(heading);

  const grid = document.createElement('div');
  grid.className = 'metrics-grid';

  Object.entries(METRIC_LABELS).forEach(([key, label]) => {
    if (metrics[key] === undefined || metrics[key] === null) return;
    const card = document.createElement('div');
    card.className = 'metric';
    const title = document.createElement('span');
    title.textContent = label;
    const value = document.createElement('span');
    value.textContent = metrics[key];
    card.append(title, value);
    grid.append(card);
  });

  if (!grid.childElementCount) {
    const empty = document.createElement('p');
    empty.textContent = 'No metrics supplied.';
    container.append(empty);
    return;
  }

  container.append(grid);
}

function renderSeverity(items = []) {
  const container = document.getElementById('severity');
  container.innerHTML = '';

  const heading = document.createElement('h2');
  heading.textContent = 'Severity breakdown';
  container.append(heading);

  if (!items.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No issues reported.';
    container.append(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'severity-list';

  items.forEach(({ severity, count }) => {
    const entry = document.createElement('li');
    entry.className = 'severity-item';
    const dot = document.createElement('span');
    dot.className = 'severity-dot';
    dot.style.background = severityColor(severity);
    const label = document.createElement('span');
    label.textContent = `${capitalize(severity)}: ${count}`;
    entry.append(dot, label);
    list.append(entry);
  });

  container.append(list);
}

function renderIssues(issues = []) {
  const container = document.getElementById('issues');
  container.innerHTML = '';

  const heading = document.createElement('h2');
  heading.textContent = 'Issues';
  container.append(heading);

  if (!issues.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No issues tracked in this review.';
    container.append(empty);
    return;
  }

  const list = document.createElement('div');
  list.className = 'issue-list';

  const template = document.getElementById('issue-template');

  issues.forEach((issue) => {
    const node = template.content.cloneNode(true);
    const article = node.querySelector('.issue');

    const severity = node.querySelector('.issue__severity');
    severity.dataset.level = issue.severity;
    severity.textContent = capitalize(issue.severity);

    const title = node.querySelector('.issue__title');
    title.textContent = issue.title;

    const status = node.querySelector('.issue__status');
    status.dataset.state = issue.status;
    status.textContent = ISSUE_STATUS_LABELS[issue.status] || capitalize(issue.status);

    const description = node.querySelector('.issue__description');
    description.textContent = issue.description;

    const meta = node.querySelector('.issue__meta');
    meta.append(makeMetaLine('Scope', formatScope(issue.scope)));
    if (issue.rationale) meta.append(makeMetaLine('Rationale', issue.rationale));
    if (issue.recommendation) {
      meta.append(makeMetaLine('Recommendation', issue.recommendation.summary));
      if (issue.recommendation.diff_snippet) {
        const code = document.createElement('pre');
        code.textContent = issue.recommendation.diff_snippet;
        meta.append(code);
      }
      if (issue.recommendation.references?.length) {
        const refs = document.createElement('div');
        refs.textContent = 'Refs: ';
        issue.recommendation.references.forEach((href, index) => {
          const link = document.createElement('a');
          link.href = href;
          link.textContent = formatLinkLabel(href);
          link.target = '_blank';
          link.rel = 'noreferrer';
          refs.append(link);
          if (index < issue.recommendation.references.length - 1) {
            refs.append(document.createTextNode(' | '));
          }
        });
        meta.append(refs);
      }
    }

    if (issue.assignee) {
      meta.append(makeMetaLine('Assignee', issue.assignee));
    }

    if (issue.tags?.length) {
      const tags = document.createElement('div');
      tags.className = 'tag-list';
      issue.tags.forEach((tag) => {
        const badge = document.createElement('span');
        badge.className = 'tag';
        badge.textContent = tag;
        tags.append(badge);
      });
      meta.append(tags);
    }

    if (issue.ui_state) {
      const uiState = Object.entries(issue.ui_state)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => `${key}: ${value}`);
      if (uiState.length) {
        meta.append(makeMetaLine('UI hints', uiState.join(', ')));
      }
    }

    list.append(article);
  });

  container.append(list);
}

function renderActions(actions = []) {
  const container = document.getElementById('actions');
  container.innerHTML = '';

  const heading = document.createElement('h2');
  heading.textContent = 'Actions';
  container.append(heading);

  if (!actions?.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No follow-up actions recorded.';
    container.append(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'simple-list';

  actions.forEach((action) => {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    title.textContent = action.title;
    const meta = document.createElement('p');
    const details = [capitalize(action.type)];
    if (action.owner) details.push(`Owner: ${action.owner}`);
    if (action.due_date) details.push(`Due: ${action.due_date}`);
    meta.textContent = details.join(' | ');
    const issues = document.createElement('p');
    issues.textContent = `Issues: ${action.issue_ids?.join(', ') || '-'}`;
    item.append(title, meta, issues);
    list.append(item);
  });

  container.append(list);
}

function renderFiles(files = []) {
  const container = document.getElementById('files');
  container.innerHTML = '';

  const heading = document.createElement('h2');
  heading.textContent = 'Files';
  container.append(heading);

  if (!files?.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No files referenced.';
    container.append(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'simple-list';

  files.forEach((file) => {
    const item = document.createElement('li');
    const title = document.createElement('h3');
    title.textContent = file.display_name || file.path;
    const meta = document.createElement('p');
    const details = [file.path];
    if (file.status) details.push(capitalize(file.status));
    meta.textContent = details.join(' | ');
    item.append(title, meta);
    if (file.issue_ids?.length) {
      const issues = document.createElement('p');
      issues.textContent = `Issues: ${file.issue_ids.join(', ')}`;
      item.append(issues);
    }
    list.append(item);
  });

  container.append(list);
}

function renderNotes(notes = []) {
  const container = document.getElementById('notes');
  container.innerHTML = '';

  const heading = document.createElement('h2');
  heading.textContent = 'Notes';
  container.append(heading);

  if (!notes?.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No additional notes.';
    container.append(empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'simple-list';

  notes.forEach((note) => {
    const item = document.createElement('li');
    item.className = 'notes-item';
    if (note.emphasis) {
      item.dataset.emphasis = note.emphasis;
    }
    if (note.title) {
      const title = document.createElement('h3');
      title.textContent = note.title;
      item.append(title);
    }
    const body = document.createElement('p');
    body.textContent = note.body;
    item.append(body);
    list.append(item);
  });

  container.append(list);
}

function createStatusPill(status) {
  const pill = document.createElement('span');
  pill.className = 'status-pill';
  pill.dataset.tone = status;
  pill.textContent = STATUS_LABELS[status] || capitalize(status);
  return pill;
}

function makeMetaLine(label, value) {
  const row = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = `${label}:`;
  const span = document.createElement('span');
  span.textContent = ` ${value}`;
  row.append(strong, span);
  return row;
}

function formatScope(scope = {}) {
  if (!scope || !scope.file) return 'N/A';
  const parts = [scope.file];
  if (scope.line_start) {
    const range = scope.line_end && scope.line_end !== scope.line_start
      ? `${scope.line_start}-${scope.line_end}`
      : `${scope.line_start}`;
    parts.push(`L${range}`);
  }
  if (scope.column) {
    parts.push(`C${scope.column}`);
  }
  return parts.join(' | ');
}

function severityColor(level) {
  switch (level) {
    case 'blocker':
      return '#f87171';
    case 'critical':
      return '#f97316';
    case 'major':
      return '#fbbf24';
    case 'minor':
      return '#38bdf8';
    default:
      return '#94a3b8';
  }
}

function capitalize(value = '') {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

function describeScope(scope = {}) {
  if (!scope || !scope.repository) return '';
  const parts = [scope.repository];
  if (scope.branch) parts.push(`branch ${scope.branch}`);
  if (scope.compare_range) parts.push(scope.compare_range);
  return parts.join(' | ');
}

function formatLinkLabel(href) {
  try {
    return new URL(href).hostname;
  } catch (error) {
    return href;
  }
}
