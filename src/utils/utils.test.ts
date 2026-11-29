import { dealDate, genRandomStr, formatDate } from './utils'

describe('test utils', () => {
  it('test the length of return value', () => {
    expect(genRandomStr(5).length).toEqual(5)
  })
  it('return value', () => {
    expect(genRandomStr(5)).toMatch(/^[a-zA-Z0-9]{5}$/)
  })
  test('deal date', () => {
    expect(dealDate('2019年2月19')).toEqual('2019-02-19')
    expect(dealDate('2019年10月29日')).toEqual('2019-10-29')
    expect(dealDate('2019年12月')).toEqual('2019-12')
    expect(dealDate('2019/2/19')).toEqual('2019-02-19')
    expect(dealDate('2019-2-19')).toEqual('2019-02-19')
    expect(dealDate('2019-2')).toEqual('2019-02')
    expect(dealDate('2019/2')).toEqual('2019-02')
    expect(dealDate('Jul 25, 2008')).toEqual('2008-07-25')
    expect(dealDate('CD, シングル, マキシ, 2024/11/27')).toEqual('2024-11-27')
  })
  test('does not invent a day or month the source left out', () => {
    expect(dealDate('Nov 2026')).toEqual('2026-11')
    expect(dealDate('November 2026')).toEqual('2026-11')
    expect(dealDate('2026')).toEqual('2026')
  })
  test('formate date', () => {
    expect(formatDate('27 September 2019', 'YYYY-MM-DD')).toEqual('2019-09-27')
    expect(formatDate('27 September 2019', 'yyyy-MM-dd')).toEqual('2019-09-27')
  })
})
