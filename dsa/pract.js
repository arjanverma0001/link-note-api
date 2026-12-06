function secondLargest(arr){
    let largest = -Infinity;
    let second = -Infinity;

    for(let a of arr){
        if(a >= largest){
            second = largest;
            largest = a;
        }
        else if(a >= second && a <=largest){
            second = a;
        }
    }
    return second;
}

console.log(secondLargest([1,3,4,2,45,6, 67]));