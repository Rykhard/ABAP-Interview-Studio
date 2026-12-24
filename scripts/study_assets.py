"""Embed each source URL and original code listing once in the offline reader."""
from copy import deepcopy


def references(data):
    for module in data.get('study-data', ()):
        yield from module['sources']
        for question in module['questions']:
            yield from question['references']
    for key in ('code-data', 'lesson-data'):
        for example in data.get(key, ()):
            yield from example['references']


def shared_assets(english, russian):
    """Keep translated titles, notes, highlights and question ordering in their own locale."""
    locales = (english, russian)
    urls = sorted({ref['url'] for data in locales for ref in references(data)})
    url_index = {url: i for i, url in enumerate(urls)}
    code = {item['id']: item['code'] for item in english['code-data']}
    if code != {item['id']: item['code'] for item in russian['code-data']}:
        raise ValueError('Code examples differ across languages')

    def compact(data):
        result = deepcopy(data)
        for ref in references(result):
            ref['url'] = url_index[ref['url']]
        for example in result['code-data']:
            del example['code']
        return result

    return {'urls': urls, 'code': code}, compact(english), compact(russian)


def restore_assets(assets, data):
    """Verify the public file by rebuilding the original structure from its embedded data."""
    result = deepcopy(data)
    for ref in references(result):
        idx = ref['url']
        if type(idx) is not int or not 0 <= idx < len(assets['urls']):
            raise ValueError('Source URL index outside the shared table')
        ref['url'] = assets['urls'][idx]
    for example in result.get('code-data', ()):
        example['code'] = assets['code'][example['id']]
    return result
