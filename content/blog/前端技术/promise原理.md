+++
date = '2026-12-13T19:23:15+08:00'
lastmod = '2026-12-13T19:23:15+08:00'
draft = false    
title = 'Promise的原理'
description = "从 Promise 的状态变化、链式调用和错误处理入手，学习如何用 JavaScript 手写 Promise 及常用静态方法。"
keywords = ["Promise","教程","js","前端"]
linktitle = "Promise的原理"
weight = "1"
tags = ["Promise","js"]
categories = ["前端技术"]
+++

# Promise的原理
promise作为js单线程异步执行的方法，解决异步任务了回调地狱callback hell的问题。
使得代码变得更优雅，结构更清晰。必学。本文将详细说明peomise的原理及手写实现。
依据课程：https://www.bilibili.com/video/BV1GA411x7z1/?spm_id_from=333.788.player.switch&vd_source=b1c06588c6b8247603b9356c32a1e5b6&p=14

## promise的工作流程

promise是一个构造函数/类。
里面维护了三种状态(PromiseState)：pending、resolved(fullfilled)、rejected;
初始为pending状态，结果是resolved或rejected状态，结果一旦出现就不能再次更改。
维护了一个值(PromiseResult)：更改状态时传入的参数。

## promise的api

### Promise构造函数/类
```js
// new Promise(executor)
new Promise((resolve, reject) => {
    // 异步任务
})
```
传入一个执行器函数,执行我们的业务代码，执行器函数两个形参方法resolve(str1), reject(str2)是内部维护的，
用于改变Promise的内部状态为resolved、rejected;内部值改为str1、str2

### Promise.prototype.then()
js是通过原型链来维护对象的继承关系的，Promise.prototype === new Promise().__prototype__，
```js
new Promise((resolve, reject) => {
    resolve("成功")
})
// p.then(onResolved, onRejected)
p.then((onResolved) => {
    // 成功的回调
    console.log(onResolved);  // 成功
}, (onRejected) => {
    // 失败的回调
})
```
then方法异步执行
接收两个函数，根据Promise的内部状态为resolved、rejected选择执行第一个函数、第二个函数。
两个函数分别有一个形参，也是内部维护的，包装的是promise变更状态时传入的信息。
onResolved为成功状态promise的内部值；onRejected为失败状态promise的内部值
返回一个promise对象，promise的状态与信息与成功，失败的回调函数有关。
1. 成功/失败回调函数体抛出错误，内部状态为rejected，信息为错误信息
2. 成功/失败回调返回非promsie对象，内部状态为resolved,信息为返回信息
3. 成功/失败回调返回promise对象，返回具有该promise的内部状态与信息的promise
4. 成功/失败回调什么都不返回，内部状态为resolved,信息为undefined
5. then方法没有传入回调函数，返回具有调用then方法的promise的内部状态与信息的promise。
异常穿透就是这个原理，因为返回失败的promise没有处理，会继续被then方法返回，因此只需在
promise链的最后使用catch()即可捕获该异常promise.

### Promise.prototype.catch()
```js
new Promise((resolve, reject) => {
    reject("失败")
})
// p.then(error)
p.catch(error => {
    console.log(error); // 失败
})
``` 
接收一个函数，当Promise内部状态为rejected时执行该回调函数。
函数有一个形参，包装的是rejected状态promise的内部值。

### Promise.resolve()
```js
let p = Promise.resolve("成功")
p.then((res) => {
    console.log(res);   // 成功
})
p = Promise.resolve(new Promise((resolve, reject) => {
    reject(404)
}))
p.catch((err) => {
    console.log(err);   // 404
})
```
快速返回一个有结果的Promise对象。
如果传入非promise对象，返回resolved状态的promise，内部值为传入参数
如果传入promise对象，返回该promise对象的状态.内部值为该promise的内部值

### Promise.reject()
```js
let p = Promise.reject("失败");

p.catch((err) => {
    console.log(err);   // 失败
})
```
快速返回一个resolved状态的promise对象，内部值为参数

### Promise.all()
```js
let p1 = Promise.resolve("成功1");
let p2 = Promise.resolve("成功2");
let p3 = Promise.resolve("成功3");

let p = Promise.all([p1, p2, p3])
p.then((res) => {
    console.log(res);   // ["成功1", "成功2", "成功3"]
})
```
接收一个promise数组，对数组的每个promise状态执行&&操作，
全为resolved时才返回状态为resolved的promise，
内部值为各个promise的内部值组成的数组。
有rejected状态时，返回状态为resolved的promise，
内部值为最先rejected的内部值

### Promise.race()
```js
let p1 = new Promise((resolve, reject) => {
setTimeout(() => {
    resolve("成功")
}, 3000)
})
let p2 = new Promise((resolve, reject) => {
setTimeout(() => {
    reject("失败")
}, 2000)
})

let p = Promise.race([p1, p2])
console.log(p);     // PromiseState:resolved;PromiseResult:失败
```
接受一个promise数组，谁先确定状态结果，返回具有该状态和内部值的promise

## async函数
用法：async 原函数()
函数的返回值是一个promise
promise的结果和状态由返回值决定，
如果原函数不抛错，返回值为promise,等同于返回Promise.resolve(原函数返回值)
原函数抛错，返回rejected的promise,内容为抛错信息

## await表达式
用法：await promise对象；其他表达式
await不能单独使用 需要在saync函数里面使用
返回成功的promise的值，失败的promise会抛错；
如果表达式为其他非promise的值，直接返回
await expr 的行为 = Promise.resolve(expr).then(后续代码)，后续代码异步执行

## 手写Promise源码
```js {filename="Promise.js"}
class Promise {
    // 构造器函数
    constructor(executor) {
        this.PromiseState = 'pending'; // Promise的状态
        this.PromiseResult = null;     // Promise的结果
        this.callbacks = [];            // 保存改变状态需要执行then的回调，这里要用数组，因为多个then的回调都需要执行

        // 这里很关键
        // this与调用该方法的位置有关。我们通常在构造函数中使用this指向实例对象，
        // 但是在resolve/reject中，this指向的是调用resolve/reject的上下文环境，而不是Promise实例对象。
        // 这里我们使用一个变量this_来保存Promise实例对象的引用，以便在resolve/reject中使用。
        const this_ = this;

        // resolve函数,修改Promise的状态为fulfilled,并且设置Promise的结果值
        function resolve(data) {
            if (this_.PromiseState !== 'pending') return; // 如果Promise的状态不是pending，直接返回，防止多次调用resolve/reject
            this_.PromiseState = 'fulfilled';
            this_.PromiseResult = data;
            // 调用then的成功的回调函数
            setTimeout(() => {
                this_.callbacks.forEach(callback => {
                    callback.onResolved(data);
                });
            })
        }
        // reject函数，修改Promise的状态为rejected，并且设置Promise的结果值
        function reject(data) {
            if (this_.PromiseState !== 'pending') return;
            this_.PromiseState = 'rejected';
            this_.PromiseResult = data;
            setTimeout(() => {
                this_.callbacks.forEach(callback => {
                    callback.onRejected(data);
                });
            })
        }

        try {
            // 同步调用执行器函数
            executor(resolve, reject);
        } catch (error) {
            // 抛出错误，调用reject函数，将Promise状态改为rejected
            reject(error.message);
        }
    }

    then(onResolved, onRejected) {
        const this_ = this;
        // 不传成功回调函数，默认设置为传递promise的状态和值
        if (typeof onResolved !== 'function') {
            onResolved = (value) => {
                return value;
            }
        }
        // 不传入失败回调，设置默认回调抛出抛出该错误
        if (typeof onRejected !== 'function') {
            onRejected = (error) => {
                throw error;
            }
        }
        return new Promise((resolve, reject) => {
            // 封装函数
            function callback(type) {
                try {
                    // 得到then方法中回调函数的返回值
                    let result = type(this_.PromiseResult);
                    // 判断返回值是否是Promise对象，如果是，则需要等待Promise对象的状态改变后再调用resolve/reject
                    // 直接调用promise的then方法，根据promise的状态来调用resolve/reject
                    if (result instanceof Promise) {
                        result.then(v => {
                            resolve(v);
                        }, r => {
                            reject(r);
                        });
                    } else {
                        // 如果返回值不是Promise对象，则直接调用resolve函数，将Promise状态改为fulfilled
                        resolve(result);
                    }
                } catch (error) {
                    reject(error);
                }
            }

            // 判断promise实例的状态,根据状态调用对应回调函数
            // 这里实现的是同步调用then的回调方法的情况
            if (this.PromiseState === 'fulfilled') {
                // then方法的执行时机是异步的
                setTimeout(() => {
                    callback(onResolved);
                })
            }
            if (this.PromiseState === 'rejected') {
                setTimeout(() => {
                    callback(onRejected);;
                })
            }
            // 如果是异步调用，则需要将回调函数存储起来，等到Promise状态改变时再调用。
            if (this.PromiseState === 'pending') {
                // 存储回调函数
                this.callbacks.push({
                    onResolved: function () {
                        callback(onResolved);
                    },
                    onRejected: function () {
                        callback(onRejected);
                    },
                })
            }
        })
    }

    catch(onRejected) {
        return this.then(undefined, onRejected);
    }

    static resolve(value) {
        return new Promise((resolve, reject) => {
            if (value instanceof Promise) {
                this.then((value) => {
                    resolve(value);
                }, (error) => {
                    reject(error);
                })
            } else {
                resolve(value);
            }
        })
    }

    static reject(value) {
        return new Promise((resolve, reject) => {
            if (value instanceof Promise) {
                this.then((value) => {
                    resolve(value);
                }, (error) => {
                    reject(error);
                })
            } else {
                reject(value);
            }
        })
    }

    static all(promises) {
        return new Promise((resolve, reject) => {
            let result = [];
            let state = true;

            for (let i = 0; i < promises.length; i++) {
                if (state === false) return;
                promises[i].then((value) => {
                    result[i] = value;
                }, (error) => {
                    state = false;
                    result = error;
                    reject(error);
                })
            }

            resolve(result);
        })
    }

    static race(promises) {
        return new Promise((resolve, reject) => {
            state = true;
            for (let i = 0; i < promises.length; i++) {
                promises[i].then((value) => {
                    resolve(value);
                }, (error) => {
                    state = false;
                    reject(error);
                })
                if (state === false) return;
            }
        })
    }
}

```
