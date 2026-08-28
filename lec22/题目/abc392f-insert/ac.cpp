#include <bits/stdc++.h>
using namespace std;

const int maxn = 5e5 + 5;
int a[maxn];
int n;

void add(int p, int v) {
    while (p <= n) {
        a[p] += v;
        p += p & -p;
    }    
}

int min_prefix(int v) {
    int p = 0;
    int sum = 0;
    for (int len = 1 << 18; len > 0; len >>= 1) {
        if (p + len <= n && sum + a[p + len] < v) {
            sum += a[p + len];
            p += len;
        }
    }
    return p + 1;
}

int main() {
    cin >> n;
    for (int i = 1; i <= n; i++)
        a[i] = i & -i;
    vector<int> p(n + 1);
    for (int i = 1; i <= n; i++)
        cin >> p[i];
    vector<int> ans(n + 1);
    for (int i = n; i >= 1; i--) {
        int pos = min_prefix(p[i]);
        add(pos, -1);
        ans[pos] = i;
    }
    for (int i = 1; i <= n; i++)
        cout << ans[i] << ' ';
    cout << '\n';
}
