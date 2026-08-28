/**
 *    author:  zjs
 *    created: 05.08.2026 10:15:11
**/
#include <bits/stdc++.h>
#include <cassert> // <bits/stdc++.h> does not include cassert since GCC 16.
using namespace std;

#ifdef LOCAL
#include "debug.h"
#else
#define debug(...) 42
#endif


// disjoint set union
// union-find
const int maxn = 6e5 + 5;
struct dsu {
    int p[maxn]; 
    int diff[maxn]; // diff[x]：点x相对于它的父节点的差值
    // parent or size. 若 x 是根，那么 p[x] 表示树的大小，把p[x]设置
    // 为树的点的数量 * -1
    int real[maxn]; // real[x]：初始编号是x的球目前的编号是什么？
    dsu(int n) { //构造函数
        for (int i = 1; i <= n; i++)
            p[i] = -1;
    }
    int leader(int x) { // 返回元素x所在的集合的代表元素（根）
        return p[x] < 0 ? x : p[x] = leader(p[x]);   
    }
    void merge(int x, int y) { // 将x所在的集合与y所在的集合合并
        int rx = leader(x);
        int ry = leader(y);
        if (rx == ry) return;
        // small-to-large 合并
        if (p[rx] < p[ry]) // rx 所在的树更大
            swap(rx, ry);
        // rx 所在的树小
        p[ry] += p[rx];
        p[rx] = ry;
    }
    int size(int x) { //x 所在的集合的大小
        return -p[leader(x)];
    }
};

int main() {
    ios::sync_with_stdio(0);
    cin.tie(0);
    int n, q;
    cin >> n >> q;
    dsu g(n);
    while (q--) {
        int type, u, v;
        cin >> type >> u >> v;
        if (type == 0)
            g.merge(u, v);
        else
            cout << (g.leader(u) == g.leader(v)) << '\n';
    }
}