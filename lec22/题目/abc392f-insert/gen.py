from random import *
from cyaron import *

def randseq(a, b, n):
    return [randint(a, b) for _ in range(n)]


# id：测试点编号，从 1 开始。
def gen_test(in_file, id):
    f = IO(in_file)
    maxn = int(5e5)
    if id == 1:
        n = 10
    elif id <= 8:
        n = randint(1, maxn)
    else:
        n = maxn
    p = [0] * n
    for i in range(n):
        p[i] = randint(1, i + 1)
    f.input_writeln(n)
    f.input_writeln(p)





if __name__ == "__main__":
    gen_test('sample.in', 1) #这是为了单独运行此脚本，生成一组小数据，检查格式是否正确。