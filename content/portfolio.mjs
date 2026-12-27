import { topics } from './topics.mjs'
import { notes } from './notes.mjs'

export const author = {
  name: 'LJK',
  profile: 'https://github.com/liujkResearch',
  intro: '我关注人如何与 AI 一起创造。在这里，我分享自己的作品、研究和一路上改变想法的时刻。'
}

export const projects = [
  {
    name: 'AI Praxis',
    subtitle: 'AI 时代的认识与实践',
    kind: '个人白皮书',
    image: 'assets/river.webp',
    href: 'praxis.html',
    description: '当 AI 开始承担更多思考和创造，人该把力气用在哪里？我从一次次真实的尝试和失败中，寻找自己的答案。'
  }
]

export const writing = [topics, ...notes]
