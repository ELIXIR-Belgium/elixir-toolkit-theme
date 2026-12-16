/**
 * Copy the current page as Markdown, for example to paste into an AI assistant.
 * Converts the rendered page content with Turndown (+ GFM plugin for tables).
 */
(function () {
    'use strict';

    // Theme UI that should not end up in the copied Markdown
    var REMOVE_SELECTORS = [
        'script', 'style', 'noscript', 'button',
        '.anchorjs-link', '.visually-hidden', '.visually-hidden-focusable', '[aria-hidden="true"]',
        '#github-buttons-wrapper', '.page-metadata', '.blog-post-nav', '.navigation-tile-arrow',
        '.dropdown-menu', '.info-logo', '.type-icon'
    ];

    var CALLOUT_TYPES = ['note', 'tip', 'warning', 'important'];

    function strongParagraph(text) {
        var p = document.createElement('p');
        var strong = document.createElement('strong');
        strong.textContent = text;
        p.appendChild(strong);
        return p;
    }

    // Keep the meaning of callouts and collapsible blocks, which the theme shows with CSS only
    function normalizeBlocks(root) {
        // Collapse toggles wrap headings in a link: keep only the heading
        root.querySelectorAll('a[data-bs-toggle="collapse"]').forEach(function (toggle) {
            toggle.replaceWith.apply(toggle, Array.prototype.slice.call(toggle.childNodes));
        });
        root.querySelectorAll('blockquote').forEach(function (quote) {
            CALLOUT_TYPES.forEach(function (type) {
                var first = quote.querySelector(':scope > p');
                if (quote.classList.contains(type + '-title') && first) {
                    var title = first.textContent.trim();
                    first.replaceWith(strongParagraph(title));
                } else if (quote.classList.contains(type)) {
                    var label = document.createElement('strong');
                    label.textContent = type.charAt(0).toUpperCase() + type.slice(1) + ':';
                    if (first) {
                        first.prepend(label, ' ');
                    } else {
                        quote.prepend(strongParagraph(label.textContent));
                    }
                }
            });
        });
        // Legacy callout include
        root.querySelectorAll('.callout').forEach(function (callout) {
            var quote = document.createElement('blockquote');
            var heading = callout.querySelector('.callout__heading');
            var content = callout.querySelector('.callout__content') || callout;
            if (heading) {
                quote.appendChild(strongParagraph(heading.textContent.trim()));
                heading.remove();
            }
            while (content.firstChild) {
                quote.appendChild(content.firstChild);
            }
            callout.replaceWith(quote);
        });
        root.querySelectorAll('details > summary').forEach(function (summary) {
            summary.replaceWith(strongParagraph(summary.textContent.trim()));
        });
    }

    function pageUrl(trigger) {
        return new URL(trigger.dataset.pageUrl, window.location.href).href;
    }

    function createService() {
        var service = new TurndownService({
            headingStyle: 'atx',
            codeBlockStyle: 'fenced',
            bulletListMarker: '-',
            emDelimiter: '*'
        });
        if (window.turndownPluginGfm) {
            service.use(turndownPluginGfm.gfm);
        }
        // A line break inside a cell would end the Markdown table row
        service.addRule('singleLineTableCell', {
            filter: ['th', 'td'],
            replacement: function (content, node) {
                var index = Array.prototype.indexOf.call(node.parentNode.childNodes, node);
                return (index === 0 ? '| ' : ' ') + content.replace(/\s*\n+\s*/g, ' ').trim() + ' |';
            }
        });
        // Rouge code blocks: the language class sits on a wrapper div, not on <code>
        service.addRule('rougeCodeBlock', {
            filter: function (node) {
                return node.nodeName === 'PRE' && node.closest('.highlighter-rouge, figure.highlight');
            },
            replacement: function (content, node) {
                var wrapper = node.closest('[class*="language-"]');
                var match = wrapper && wrapper.className.match(/language-(\S+)/);
                var language = match && match[1] !== 'plaintext' ? match[1] : '';
                var code = node.textContent.replace(/\n$/, '');
                var fence = '```';
                while (code.indexOf(fence) !== -1) {
                    fence += '`';
                }
                return '\n\n' + fence + language + '\n' + code + '\n' + fence + '\n\n';
            }
        });
        return service;
    }

    function pageToMarkdown(trigger) {
        var content = document.getElementById('content');
        if (!content) {
            return '';
        }
        var clone = content.cloneNode(true);
        clone.querySelectorAll(REMOVE_SELECTORS.join(',')).forEach(function (el) {
            el.remove();
        });
        normalizeBlocks(clone);
        // Make links and images absolute so they still work outside the website
        clone.querySelectorAll('a[href]').forEach(function (a) {
            a.setAttribute('href', a.href);
        });
        clone.querySelectorAll('img[src]').forEach(function (img) {
            img.setAttribute('src', img.src);
        });

        var parts = ['# ' + trigger.dataset.pageTitle];
        if (trigger.dataset.pageDescription) {
            parts.push('> ' + trigger.dataset.pageDescription);
        }
        parts.push('Source: ' + pageUrl(trigger));
        parts.push(createService().turndown(clone));
        return parts.join('\n\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
    }

    function showFeedback(trigger, message, icon) {
        var buttonIcon = trigger.querySelector('i');
        var status = trigger.closest('.copy-page').querySelector('.copy-page-status');
        var tooltip = bootstrap.Tooltip.getInstance(trigger);
        buttonIcon.className = icon;
        status.textContent = message;
        if (tooltip) {
            tooltip.setContent({ '.tooltip-inner': message });
        }
        setTimeout(function () {
            buttonIcon.className = 'icon-copy';
            status.textContent = '';
            if (tooltip) {
                tooltip.setContent({ '.tooltip-inner': trigger.getAttribute('aria-label') });
            }
        }, 2000);
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (typeof ClipboardJS === 'undefined' || typeof TurndownService === 'undefined') {
            return;
        }
        var clipboard = new ClipboardJS('.copy-page-markdown', { text: pageToMarkdown });
        clipboard.on('success', function (event) {
            event.clearSelection();
            showFeedback(event.trigger, 'Copied!', 'icon-check');
        });
        clipboard.on('error', function (event) {
            showFeedback(event.trigger, 'Copying failed', 'icon-x');
        });
    });
})();
