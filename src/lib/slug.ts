// Same pattern as the workspaces_slug_format constraint. Check before navigating to `/${slug}`,
// so a stored value can never send the browser to another site.
export const isSlug = (value: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
