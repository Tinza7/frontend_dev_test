
export function focusBlock(id: string) {
    requestAnimationFrame(() => {
        document.querySelector<HTMLElement>(`[data-block-id="${id}"] textarea, [data-block-id="${id}"] input`)?.focus();
    });
}