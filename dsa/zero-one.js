let arr = [1,0,0,1,0,0,0,1,0,0,0,0];

function zeroOne(arr){
    left = 0;
    right = 0;
    end = arr.length - 1;

    while(right <= end){
        if(arr[right] == 1){
            right++;
            continue;
        }
        if(arr[right] === 0){
            swap(arr, left, right);
            left++;
            right++;
        }
    }

    return arr;
}

function swap(arr, left, right){
    const temp = arr[left];
    arr[left] = arr[right];
    arr[right] = temp;
}

console.log(zeroOne(arr));