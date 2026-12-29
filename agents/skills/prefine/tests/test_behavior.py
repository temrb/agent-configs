"""Check Prefine's lookup links and evaluator data without a live model."""
import copy
import json
from pathlib import Path
import re
import unittest


def check_default_links(skill):
    default = skill.partition('## Default target\n')[2].split('\n## ', 1)[0]
    identifiers = re.findall(r'`([a-z0-9.-]+)`', default)
    if len(identifiers) != 1:
        raise ValueError('expected one default model identifier')
    model = identifiers[0]
    adapter = skill.partition('### OpenAI adapter\n')[2].split('\n### ', 1)[0]
    base = 'https://developers.openai.com/api/docs'
    for path in (f'models/{model}',
                 f'guides/latest-model/{model}.md#prompting-best-practices'):
        if f']({base}/{path})' not in adapter:
            raise ValueError(f'missing default lookup link for {path}')


class DefaultLinkTests(unittest.TestCase):
    def test_default_links(self):
        skill = (Path(__file__).parents[1] / 'SKILL.md').read_text()
        check_default_links(skill)
        for prefix in ('models/', 'guides/latest-model/'):
            link = re.search(r'https://developers\.openai\.com/api/docs/'
                             + prefix + r'[^)]+', skill).group()
            for replacement in ('', link.replace(prefix, prefix + 'wrong-')):
                with self.subTest(link=link, replacement=replacement):
                    with self.assertRaises(ValueError):
                        check_default_links(skill.replace(link, replacement))


def behavior_cases(value):
    """Validate deterministic case structure, independently of live evaluation."""
    if not isinstance(value, dict) or type(value.get('schema_version')) is not int or value['schema_version'] != 1:
        raise ValueError('unsupported behavior case schema')
    cases = value.get('cases')
    if not isinstance(cases, list) or not cases:
        raise ValueError('behavior cases must be a nonempty list')
    seen = set()
    for case in cases:
        if not isinstance(case, dict):
            raise ValueError('behavior case must be an object')
        identifier = case.get('id')
        if not isinstance(identifier, str) or not identifier.strip() or identifier in seen:
            raise ValueError('behavior case IDs must be nonempty and unique')
        seen.add(identifier)
        turns = case.get('turns')
        if not isinstance(turns, list) or not turns or not all(isinstance(t, str) and t.strip() for t in turns):
            raise ValueError('behavior case requires nonempty turns')
        if not isinstance(case.get('expected'), str) or not case['expected'].strip():
            raise ValueError('behavior case requires expectations')


class BehaviorFixtureTests(unittest.TestCase):
    def test_behavior_fixture_structure(self):
        path = Path(__file__).parent / 'fixtures/prefine-behavior.json'
        value = json.loads(path.read_text())
        behavior_cases(value)
        for mutate in (lambda v: v.update(schema_version=True),
                       lambda v: v.update(schema_version=2),
                       lambda v: v['cases'].append(copy.deepcopy(v['cases'][0])),
                       lambda v: v['cases'][0].update(turns=[]),
                       lambda v: v['cases'][0].update(turns=[' ']),
                       lambda v: v['cases'][0].update(expected='')):
            invalid = copy.deepcopy(value)
            mutate(invalid)
            with self.assertRaises(ValueError):
                behavior_cases(invalid)
        neutral = next(c for c in value['cases'] if c['id'] == 'neutral')
        self.assertIn('target: model-neutral/auto\n', neutral['turns'][0])
        required = {'unsupported-mixed-target', 'default', 'openai-override',
                    'wrong-guide', 'default-guide-unavailable', 'retrieval-failure',
                    'mixed-context', 'authorized-second-source', 'guidance-boundary'}
        self.assertFalse(required.difference(c['id'] for c in value['cases']))


if __name__ == "__main__":
    unittest.main()
