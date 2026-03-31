/**
 * exportMarkdown(design, filename)
 * 
 * Generates a Markdown string from the design object and downloads it as a .md file.
 * 
 * @param {object} design   - The design object { idea, result: { architecture, services, ... } }
 * @param {string} filename - Output file name (should end with .md)
 */
export function exportMarkdown(design, filename = 'system-design.md') {
  const { idea, result } = design;
  
  let md = `# System Design: ${idea}\n\n`;
  
  // Architecture
  md += `## Architecture Overview\n\n${result.architecture}\n\n`;
  
  // Services
  md += `## Services\n\n`;
  result.services.forEach(service => {
    md += `- ${service}\n`;
  });
  md += `\n`;
  
  // Tech Stack
  if (result.techStack) {
    md += `## Tech Stack\n\n`;
    Object.entries(result.techStack).forEach(([category, items]) => {
      md += `### ${category.charAt(0).toUpperCase() + category.slice(1)}\n`;
      items.forEach(item => {
        md += `- ${item}\n`;
      });
      md += `\n`;
    });
  }
  
  // Database
  if (result.database && result.database.length > 0) {
    md += `## Database Schema\n\n`;
    result.database.forEach(table => {
      md += `### Table: ${table.name}\n\n`;
      
      // Table Header
      md += `| ${table.columns.join(' | ')} |\n`;
      md += `| ${table.columns.map(() => '---').join(' | ')} |\n`;
      
      // Table Rows
      table.rows.forEach(row => {
        md += `| ${row.join(' | ')} |\n`;
      });
      md += `\n`;
    });
  }
  
  // API Endpoints
  if (result.apis && result.apis.length > 0) {
    md += `## API Endpoints\n\n`;
    md += `| Method | Path | Description |\n`;
    md += `| --- | --- | --- |\n`;
    result.apis.forEach(api => {
      const parts = api.split(' ');
      const method = parts[0];
      const rest = parts.slice(1).join(' ');
      const [path, ...descParts] = rest.split(' - ');
      const description = descParts.join(' - ');
      md += `| ${method} | \`${path}\` | ${description || ''} |\n`;
    });
    md += `\n`;
  }
  
  // Workflows (Mermaid)
  if (result.workflows && result.workflows.length > 0) {
    md += `## Workflows\n\n`;
    result.workflows.forEach(wf => {
      md += `### ${wf.name}\n\n`;
      if (wf.description) md += `${wf.description}\n\n`;
      md += `\`\`\`mermaid\n${wf.diagram}\n\`\`\`\n\n`;
    });
  }
  
  // Scaling
  if (result.scaling && result.scaling.length > 0) {
    md += `## Scaling Strategy\n\n`;
    result.scaling.forEach(item => {
      md += `- ${item}\n`;
    });
    md += `\n`;
  }
  
  // Security
  if (result.security && result.security.length > 0) {
    md += `## Security Recommendations\n\n`;
    result.security.forEach(item => {
      md += `- ${item}\n`;
    });
    md += `\n`;
  }
  
  // Download the file
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
