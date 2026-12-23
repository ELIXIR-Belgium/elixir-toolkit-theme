---
title: News
github:
    file_path: _data/news.yml
---


## Examples

### Default news timeline

Use this snippet:

```liquid
{% raw %}{% include news.html %}{% endraw %}
```


This renders as:

{% include news.html %}

### News timeline with title, caption and truncation

Use this snippet:

```liquid
{% raw %}{% include news.html title=true truncate=true caption=true caption_url="/news" %}{% endraw %}
```

This renders as:

{% include news.html title=true truncate=true caption=true caption_url="/news" %}


### Parameters

* **`title`**: Show *What's new?* as a heading (`true` or `false`).
* **`caption`**: Show the "For more news please visit our news page." caption (`true` or `false`).
* **`caption_url`**: Use a custom URL when the main news page is not served at `/news`.
* **`truncate`**: Collapse descriptions longer than 40 words behind a button (`true` or `false`).
* **`limit`**: Limit the number of news items shown.
* **`rss`**: Set to `false` to hide the "Subscribe via RSS" button when the [RSS feed](#rss-feed) is enabled. The button is never shown when `limit` or `caption` is set.

### RSS feed

The news items can also be published as an Atom feed at `/feed/news.xml`, so readers can follow the news in a feed reader. The feed is disabled by default. To enable it, add this to `_config.yml`:

```yaml
theme_variables:
  news_feed: true
```

Every page then announces the feed to feed readers, and the news timeline shows a "Subscribe via RSS" button.

An entry in the feed holds the name, date and description of a news item. News items have no page of their own, so an entry links to its pull request when `linked_pr` is set, and to the homepage otherwise.
