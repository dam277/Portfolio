import type SvgVar from "./svg-vars";

/**
 * Renders an SVG template by replacing variables with their corresponding values.
 * @param svgTemplate The SVG template string containing variables to be replaced.
 * @param variables A record mapping SvgVar keys to their replacement string values.
 * @returns The rendered SVG string with variables replaced by their corresponding values.
 */
function renderSvg(svgTemplate: string, variables: Record<string, string>): string 
{
    // Initialize the template with the provided SVG template
    let template = svgTemplate;

    // Iterate over each key-value pair in the variables object
    for (const [key, value] of Object.entries(variables)) 
        template = template.replaceAll(key, value);
    
    return template;
}

/**
 * Escapes special characters in a string for safe use in XML.
 * @param str The input string to be escaped for XML.
 * @returns The escaped string with special characters replaced by their corresponding XML entities.
 */
export function escapeXml(str: string): string
{
    // Replace special characters with their corresponding XML entities
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export default renderSvg;