/**
 * Give the cURL tab its own label on one code block.
 *
 * CodeTabsWithContext labels a cURL tab "DAS (cURL)" unless the example has a
 * `label`. Pages whose cURL calls are not DAS calls pass `curlLabel` instead.
 * The examples are shared between pages, so they are copied, never changed.
 */
export function applyCurlLabel(examples, curlLabel) {
  if (!curlLabel) return examples
  return examples.map((example) =>
    example.framework.toLowerCase() === 'curl' ? { ...example, label: curlLabel } : example
  )
}
